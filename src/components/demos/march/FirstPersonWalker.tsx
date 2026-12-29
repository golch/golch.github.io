import { useEffect, useRef, type MutableRefObject } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import { Euler, Vector3 } from 'three';

export interface FirstPersonVirtualInput {
  /** -1 (후진) ~ +1 (전진) */
  forward: number;
  /** -1 (좌측 이동) ~ +1 (우측 이동) */
  strafe: number;
  /** 자동 걷기 ON/OFF */
  autoWalk: boolean;
}

interface FirstPersonWalkerProps {
  resetToken?: number;
  virtualInputRef?: MutableRefObject<FirstPersonVirtualInput>;
}

const START_POS = new Vector3(4.2, 1.62, 18.5);
const EYE_HEIGHT = 1.62;

// 펜스 내부 보행 영역 제한
const MIN_X = -0.65;
const MAX_X = 12.15;
const MIN_Z = -21.5;
const MAX_Z = 31.0;

/**
 * 참여자 1인칭 걷기 컨트롤러 (PC 키보드 + 모바일 멀티터치 조이스틱/자동 걷기 지원)
 * - ↑/↓ (또는 W/S): 앞/뒤 이동 + 걷기 헤드밥
 * - ←/→ (또는 A/D): 좌/우 회전
 * - 마우스/터치 드래그: 자유 시선 회전(위·아래 포함)
 * - virtualInputRef: 모바일 가상 조이스틱(전후/좌우 이동) & 자동 걷기 입력
 */
export default function FirstPersonWalker({
  resetToken = 0,
  virtualInputRef,
}: FirstPersonWalkerProps) {
  const { camera, gl } = useThree();

  const keysRef = useRef<Record<string, boolean>>({});
  const yawRef = useRef(0); // 0 = -Z 방향(무대·국회의사당 정면)
  const pitchRef = useRef(0.06); // 살짝 위를 바라봐 표지판과 돔이 잘 보이도록
  const posRef = useRef(START_POS.clone());
  const bobPhaseRef = useRef(0);
  const lookPointerIdRef = useRef<number | null>(null);
  const lastMouseRef = useRef({ x: 0, y: 0 });
  const eulerRef = useRef(new Euler(0, 0, 0, 'YXZ'));

  // 초기 위치 및 리셋 처리
  useEffect(() => {
    posRef.current.copy(START_POS);
    yawRef.current = 0.04;
    pitchRef.current = 0.06;
    bobPhaseRef.current = 0;

    camera.position.copy(posRef.current);
    eulerRef.current.set(pitchRef.current, yawRef.current, 0, 'YXZ');
    camera.quaternion.setFromEuler(eulerRef.current);
  }, [resetToken, camera]);

  // 키보드 & 마우스/터치 드래그 이벤트 (멀티터치 시선 분리)
  useEffect(() => {
    const dom = gl.domElement;
    const prevTouchAction = dom.style.touchAction;
    dom.style.touchAction = 'none';

    const handleKeyDown = (e: KeyboardEvent) => {
      if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(e.code)) {
        e.preventDefault();
      }
      keysRef.current[e.code] = true;
    };

    const handleKeyUp = (e: KeyboardEvent) => {
      keysRef.current[e.code] = false;
    };

    const handlePointerDown = (e: PointerEvent) => {
      if (lookPointerIdRef.current !== null) return;
      lookPointerIdRef.current = e.pointerId;
      lastMouseRef.current = { x: e.clientX, y: e.clientY };
      dom.style.cursor = 'grabbing';
    };

    const handlePointerMove = (e: PointerEvent) => {
      if (lookPointerIdRef.current !== e.pointerId) return;
      const dx = e.clientX - lastMouseRef.current.x;
      const dy = e.clientY - lastMouseRef.current.y;
      lastMouseRef.current = { x: e.clientX, y: e.clientY };

      const sensitivity = e.pointerType === 'touch' ? 0.0055 : 0.0045;
      yawRef.current -= dx * sensitivity;
      pitchRef.current = Math.max(
        -0.55,
        Math.min(0.85, pitchRef.current - dy * (sensitivity * 0.9))
      );
    };

    const handlePointerUp = (e: PointerEvent) => {
      if (lookPointerIdRef.current !== e.pointerId) return;
      lookPointerIdRef.current = null;
      dom.style.cursor = 'grab';
    };

    const handleBlur = () => {
      keysRef.current = {};
      lookPointerIdRef.current = null;
    };

    dom.style.cursor = 'grab';
    window.addEventListener('keydown', handleKeyDown, { passive: false });
    window.addEventListener('keyup', handleKeyUp);
    window.addEventListener('blur', handleBlur);
    dom.addEventListener('pointerdown', handlePointerDown);
    window.addEventListener('pointermove', handlePointerMove);
    window.addEventListener('pointerup', handlePointerUp);
    window.addEventListener('pointercancel', handlePointerUp);

    return () => {
      dom.style.touchAction = prevTouchAction;
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('keyup', handleKeyUp);
      window.removeEventListener('blur', handleBlur);
      dom.removeEventListener('pointerdown', handlePointerDown);
      window.removeEventListener('pointermove', handlePointerMove);
      window.removeEventListener('pointerup', handlePointerUp);
      window.removeEventListener('pointercancel', handlePointerUp);
    };
  }, [gl]);

  useFrame((_, delta) => {
    const dt = Math.min(delta, 0.05);
    const keys = keysRef.current;
    const vInput = virtualInputRef?.current;

    const turnSpeed = 1.65;
    const moveSpeed = keys['ShiftLeft'] || keys['ShiftRight'] ? 7.0 : 4.2;

    if (keys['ArrowLeft'] || keys['KeyA']) yawRef.current += turnSpeed * dt;
    if (keys['ArrowRight'] || keys['KeyD']) yawRef.current -= turnSpeed * dt;

    let forwardInput = 0;
    if (keys['ArrowUp'] || keys['KeyW']) forwardInput += 1;
    if (keys['ArrowDown'] || keys['KeyS']) forwardInput -= 1;

    let strafeInput = 0;
    if (vInput) {
      forwardInput += vInput.forward;
      strafeInput += vInput.strafe;
      // 자동 걷기가 켜져 있고 수동 전/후진 입력이 없을 때 부드럽게 전진
      if (vInput.autoWalk && Math.abs(forwardInput) < 0.05) {
        forwardInput = 0.62;
      }
    }

    // 대각선 이동 속도 정규화
    const mag = Math.hypot(forwardInput, strafeInput);
    if (mag > 1) {
      forwardInput /= mag;
      strafeInput /= mag;
    }

    if (mag > 0.02) {
      const fx = -Math.sin(yawRef.current);
      const fz = -Math.cos(yawRef.current);
      const rx = Math.cos(yawRef.current);
      const rz = -Math.sin(yawRef.current);

      const moveX = (fx * forwardInput + rx * strafeInput) * moveSpeed * dt;
      const moveZ = (fz * forwardInput + rz * strafeInput) * moveSpeed * dt;

      posRef.current.x = Math.max(MIN_X, Math.min(MAX_X, posRef.current.x + moveX));
      posRef.current.z = Math.max(MIN_Z, Math.min(MAX_Z, posRef.current.z + moveZ));
      bobPhaseRef.current += dt * (moveSpeed > 5 ? 11.5 : 8.5) * Math.min(1, mag);
    }

    const headBobY = mag > 0.02 ? Math.sin(bobPhaseRef.current) * 0.042 * Math.min(1, mag) : 0;
    camera.position.set(posRef.current.x, EYE_HEIGHT + headBobY, posRef.current.z);

    eulerRef.current.set(pitchRef.current, yawRef.current, 0, 'YXZ');
    camera.quaternion.setFromEuler(eulerRef.current);
  });

  return null;
}
