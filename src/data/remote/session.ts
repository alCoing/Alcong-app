/** 지금 열어 둔 같이 그리기 세션 id (보내기로 세션을 끝낼 때 씀) */
let canvasSessionId: string | null = null;

export const getCanvasSessionId = () => canvasSessionId;
export const setCanvasSessionId = (id: string | null) => {
  canvasSessionId = id;
};
