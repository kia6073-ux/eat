(() => {
  "use strict";

  const STORAGE_KEY = "wemuk-menu-wheel";
  const SLOT_COUNT = 10;
  const DEFAULT_MENUS = [
    "김밥", "라면", "돈까스", "치킨", "피자",
    "국밥", "떡볶이", "초밥", "마라탕", "샐러드"
  ];

  // 세그먼트 색 (5색 반복)
  const COLORS = [
    "#e85c4a", "#f2c14e", "#6fb98f", "#3f9c96", "#c97b4a"
  ];

  const canvas = document.getElementById("wheel");
  const ctx = canvas.getContext("2d");
  const spinBtn = document.getElementById("spinBtn");
  const resetBtn = document.getElementById("resetBtn");
  const resultEl = document.getElementById("result");
  const menuListEl = document.getElementById("menuList");

  let menus = loadMenus();
  let spinning = false;
  let currentRotation = 0;

  // ---------- 입력 칸 생성 ----------
  function buildInputs() {
    menuListEl.innerHTML = "";
    for (let i = 0; i < SLOT_COUNT; i++) {
      const li = document.createElement("li");
      li.className = "menu-row";

      const num = document.createElement("span");
      num.className = "num";
      num.style.background = COLORS[i % COLORS.length];
      num.textContent = String(i + 1);

      const input = document.createElement("input");
      input.type = "text";
      input.maxLength = 12;
      input.placeholder = `메뉴 ${i + 1}`;
      input.value = menus[i] || "";
      input.dataset.idx = String(i);
      input.addEventListener("input", onInputChange);

      li.appendChild(num);
      li.appendChild(input);
      menuListEl.appendChild(li);
    }
  }

  function onInputChange(e) {
    const idx = Number(e.target.dataset.idx);
    menus[idx] = e.target.value.trim();
    saveMenus();
    drawWheel();
  }

  // ---------- 저장/불러오기 ----------
  function loadMenus() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed) && parsed.length === SLOT_COUNT) return parsed;
      }
    } catch (err) {
      /* 저장된 값이 없거나 손상된 경우 기본값 사용 */
    }
    return DEFAULT_MENUS.slice();
  }

  function saveMenus() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(menus));
    } catch (err) {
      /* 저장 실패는 조용히 무시 (예: 프라이빗 모드) */
    }
  }

  // ---------- 휠 그리기 ----------
  function drawWheel() {
    const w = canvas.width;
    const h = canvas.height;
    const cx = w / 2;
    const cy = h / 2;
    const r = w / 2 - 6;
    const segAngle = (Math.PI * 2) / SLOT_COUNT;

    ctx.clearRect(0, 0, w, h);

    // 바깥 테두리 (접시 느낌)
    ctx.save();
    ctx.beginPath();
    ctx.arc(cx, cy, r + 4, 0, Math.PI * 2);
    ctx.fillStyle = "#1e2921";
    ctx.fill();
    ctx.restore();

    for (let i = 0; i < SLOT_COUNT; i++) {
      const start = -Math.PI / 2 + i * segAngle;
      const end = start + segAngle;
      const label = (menus[i] || "").trim();
      const isEmpty = label.length === 0;

      ctx.save();
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.arc(cx, cy, r, start, end);
      ctx.closePath();
      ctx.fillStyle = isEmpty ? "#3a493d" : COLORS[i % COLORS.length];
      ctx.fill();
      ctx.strokeStyle = "#f1eee4";
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.restore();

      if (!isEmpty) {
        ctx.save();
        ctx.translate(cx, cy);
        ctx.rotate(start + segAngle / 2);
        ctx.textAlign = "right";
        ctx.textBaseline = "middle";
        ctx.fillStyle = "#f6efdd";
        ctx.font = "600 20px 'Noto Sans KR', sans-serif";
        ctx.fillText(truncate(label, 8), r - 18, 0);
        ctx.restore();
      }
    }

    // 중심 원 (허브 버튼이 위에 얹혀서 대부분 가려짐)
    ctx.save();
    ctx.beginPath();
    ctx.arc(cx, cy, 46, 0, Math.PI * 2);
    ctx.fillStyle = "#f6efdd";
    ctx.fill();
    ctx.restore();
  }

  function truncate(str, max) {
    return str.length > max ? str.slice(0, max - 1) + "…" : str;
  }

  // ---------- 스핀 ----------
  function getFilledIndexes() {
    const idxs = [];
    for (let i = 0; i < SLOT_COUNT; i++) {
      if ((menus[i] || "").trim().length > 0) idxs.push(i);
    }
    return idxs;
  }

  function spin() {
    if (spinning) return;
    const filled = getFilledIndexes();
    if (filled.length === 0) {
      resultEl.textContent = "메뉴를 먼저 채워주세요!";
      resultEl.classList.remove("show");
      void resultEl.offsetWidth;
      resultEl.classList.add("show");
      return;
    }

    spinning = true;
    spinBtn.disabled = true;
    resultEl.textContent = "";
    resultEl.classList.remove("show");

    const target = filled[Math.floor(Math.random() * filled.length)];
    const segAngleDeg = 360 / SLOT_COUNT;
    const targetCenter = target * segAngleDeg + segAngleDeg / 2; // 상단 기준 각도
    const jitter = (Math.random() - 0.5) * segAngleDeg * 0.6;
    const extraSpins = 6 + Math.floor(Math.random() * 3);

    const currentMod = ((currentRotation % 360) + 360) % 360;
    let desiredMod = (360 - targetCenter - jitter) % 360;
    if (desiredMod < 0) desiredMod += 360;

    let delta = desiredMod - currentMod;
    if (delta <= 0) delta += 360;

    currentRotation += delta + extraSpins * 360;
    canvas.style.transform = `rotate(${currentRotation}deg)`;

    const onEnd = () => {
      canvas.removeEventListener("transitionend", onEnd);
      spinning = false;
      spinBtn.disabled = false;
      resultEl.textContent = `오늘은 "${menus[target]}" 어때요?`;
      resultEl.classList.add("show");
    };
    canvas.addEventListener("transitionend", onEnd);
  }

  // ---------- 초기화 ----------
  function resetToDefault() {
    menus = DEFAULT_MENUS.slice();
    saveMenus();
    buildInputs();
    drawWheel();
    resultEl.textContent = "";
    resultEl.classList.remove("show");
  }

  spinBtn.addEventListener("click", spin);
  resetBtn.addEventListener("click", resetToDefault);

  buildInputs();
  drawWheel();
})();
