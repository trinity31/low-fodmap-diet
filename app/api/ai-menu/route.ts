import { NextResponse } from 'next/server';

export async function POST() {
  const provider = process.env.AI_PROVIDER_NAME;
  const model = process.env.AI_MODEL_NAME;

  if (!provider || !model) {
    return NextResponse.json(
      {
        error: 'configuration_required',
        message: 'AI 제공자, 모델, 검증된 식품 목록, 자동 검사 기준이 확정되지 않아 생성 메뉴를 만들거나 저장하지 않습니다.'
      },
      { status: 503 }
    );
  }

  return NextResponse.json(
    {
      error: 'not_implemented',
      message: 'AI 호출 형식과 검증 기준이 승인된 뒤 서버 측 어댑터에서만 구현해야 합니다.'
    },
    { status: 501 }
  );
}
