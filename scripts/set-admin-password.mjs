import {randomBytes} from 'node:crypto';
import {mkdir,readFile,writeFile,lstat,realpath,chmod} from 'node:fs/promises';
import {resolve,dirname} from 'node:path';
import {fileURLToPath} from 'node:url';
import {hashPassword} from '../lib/server/admin-auth.ts';

const root=await realpath(resolve(dirname(fileURLToPath(import.meta.url)),'..'));
const target=resolve(root,'.env.local'),folder=resolve(root,'.runtime/admin');
try{if((await lstat(target)).isSymbolicLink())throw new Error('Refusing a symlink environment file.');}catch(error){if(error.code!=='ENOENT')throw error;}
const previous=await readFile(target,'utf8').catch(error=>{if(error.code==='ENOENT')return '';throw error;});
const existing=previous.match(/^ADMIN_PASSWORD_HASH=(.*)$/m)?.[1]?.trim();
if(existing&&existing!=='""'&&existing!=="''"&&!process.argv.includes('--rotate'))throw new Error('Admin password already configured. Use --rotate to replace it.');
const password=randomBytes(24).toString('base64url'),hash=await hashPassword(password);
// Next.js expands dollar signs in dotenv values, including scrypt separators.
const line=`ADMIN_PASSWORD_HASH="${hash.replaceAll('$','\\$')}"`;
const next=/^ADMIN_PASSWORD_HASH=.*$/m.test(previous)?previous.replace(/^ADMIN_PASSWORD_HASH=.*$/m,()=>line):`${previous.trimEnd()}\n${line}\n`;
await mkdir(folder,{recursive:true,mode:0o700});
const credentials=resolve(folder,'initial-password.txt');
await writeFile(credentials,`관리자 주소: /admin\n관리자 비밀번호: ${password}\n\n외부에 공유하거나 Git에 추가하지 마세요.\n`,{mode:0o600});
await writeFile(target,next,{mode:0o600});
await chmod(target,0o600);
await chmod(credentials,0o600);
console.log(`관리자 비밀번호를 설정했습니다. 비밀번호 파일: ${credentials}`);
console.log('배포 환경에는 ADMIN_PASSWORD_HASH를 별도로 반영하고 재배포해야 합니다.');
