// ========================================
//  STATE
// ========================================
let cardStep = 0;  // 0=cover, 1=inner, 2=final
let videoStream = null;
let capturedImageData = null;

// ========================================
//  CONFETTI
// ========================================
function createConfetti(containerId) {
  const container = document.getElementById(containerId);
  if (!container) return;
  const colors = ['#FFB7C5','#C9B8FF','#B5EAD7','#FFDAC1','#FFF1C0','#C7E9FF','#FF8FAB','#A78BFA'];
  for (let i = 0; i < 45; i++) {
    const piece = document.createElement('div');
    piece.className = 'confetti-piece';
    piece.style.left   = Math.random() * 100 + 'vw';
    piece.style.backgroundColor = colors[Math.floor(Math.random() * colors.length)];
    const size = Math.random() * 9 + 6;
    piece.style.width  = size + 'px';
    piece.style.height = size + 'px';
    piece.style.borderRadius = Math.random() > 0.5 ? '50%' : '3px';
    piece.style.animationDuration = (Math.random() * 5 + 4) + 's';
    piece.style.animationDelay   = (Math.random() * 6) + 's';
    container.appendChild(piece);
  }
}

// ========================================
//  SCREEN TRANSITIONS
// ========================================
function showScreen(nextId) {
  const current = document.querySelector('.screen.active');
  if (current) {
    current.classList.add('exit');
    current.classList.remove('active');
    setTimeout(() => current.classList.remove('exit'), 700);
  }
  setTimeout(() => {
    const next = document.getElementById(nextId);
    if (next) next.classList.add('active');
  }, 250);
}

// ========================================
//  SCREEN 1 → 2: OPEN CARD
// ========================================
function goToCard() {
  showScreen('screen-card');
  createConfetti('confetti2');
  // Reset card
  cardStep = 0;
  showSpread('spread-cover');
  updateCounter();
}

// ========================================
//  CARD NAVIGATION
// ========================================
function showSpread(id) {
  ['spread-cover','spread-inner','spread-final'].forEach(sid => {
    const el = document.getElementById(sid);
    if (!el) return;
    if (sid === id) {
      el.classList.remove('hidden');
    } else {
      el.classList.add('hidden');
    }
  });
}

function updateCounter() {
  const el = document.getElementById('pageCounter');
  if (cardStep === 0) el.textContent = 'Click thiệp để lật ✨';
  else if (cardStep === 1) el.textContent = 'Click để xem tiếp 💖';
  else el.textContent = 'Click nút để tiếp tục! 🎁';
}

function handleCardClick(evt) {
  // Prevent flip when clicking "Click me" button
  if (evt.target.closest && evt.target.closest('#clickMeBtn')) return;

  if (cardStep === 0) {
    cardStep = 1;
    transitionSpreads('spread-cover', 'spread-inner');
    updateCounter();
  } else if (cardStep === 1) {
    cardStep = 2;
    transitionSpreads('spread-inner', 'spread-final');
    updateCounter();
  }
  // cardStep === 2: handled by clickMeBtn
}

function transitionSpreads(fromId, toId) {
  const from = document.getElementById(fromId);
  const to   = document.getElementById(toId);
  if (!from || !to) return;

  // Slide out
  from.style.transition = 'opacity 0.45s ease, transform 0.45s ease';
  from.style.opacity = '0';
  from.style.transform = 'translateX(-30px) scale(0.96)';

  setTimeout(() => {
    from.classList.add('hidden');
    from.style.opacity = '';
    from.style.transform = '';
    from.style.transition = '';

    to.classList.remove('hidden');
    to.style.opacity = '0';
    to.style.transform = 'translateX(30px) scale(0.96)';
    to.style.transition = 'opacity 0.45s ease, transform 0.45s ease';

    // Force reflow
    to.offsetHeight;

    to.style.opacity = '1';
    to.style.transform = 'translateX(0) scale(1)';

    setTimeout(() => {
      to.style.transition = '';
    }, 500);
  }, 380);
}

// ========================================
//  SCREEN 2 → 3: CAMERA
// ========================================
function goToCamera() {
  showScreen('screen-camera');
  startCamera();
}

// ========================================
//  CAMERA
// ========================================
async function startCamera() {
  try {
    videoStream = await navigator.mediaDevices.getUserMedia({
      video: { facingMode: 'user', width: { ideal: 640 }, height: { ideal: 480 } },
      audio: false
    });
    document.getElementById('videoFeed').srcObject = videoStream;
  } catch (err) {
    console.error('Camera error:', err);
    alert('⚠️ Không thể truy cập camera!\nVui lòng cho phép truy cập camera và thử lại.');
  }
}

function stopCamera() {
  if (videoStream) {
    videoStream.getTracks().forEach(t => t.stop());
    videoStream = null;
  }
}

// ========================================
//  COUNTDOWN & CAPTURE
// ========================================
function startCountdown() {
  const btn = document.getElementById('btnCapture');
  btn.disabled = true;

  const display = document.getElementById('countdownDisplay');
  const numEl   = document.getElementById('countdownNumber');
  let count = 3;

  display.style.display = 'flex';
  numEl.textContent = count;

  const tick = setInterval(() => {
    count--;
    if (count > 0) {
      numEl.textContent = count;
      numEl.style.animation = 'none';
      numEl.offsetHeight;
      numEl.style.animation = 'countPop 0.8s ease-out';
    } else {
      clearInterval(tick);
      numEl.textContent = '📸';
      setTimeout(() => {
        display.style.display = 'none';
        capturePhoto();
        btn.disabled = false;
      }, 650);
    }
  }, 900);
}

function capturePhoto() {
  // Flash
  const flash = document.createElement('div');
  flash.className = 'flash-overlay';
  document.body.appendChild(flash);
  setTimeout(() => flash.remove(), 650);

  const video  = document.getElementById('videoFeed');
  const canvas = document.getElementById('photoCanvas');
  const ctx    = canvas.getContext('2d');

  canvas.width  = video.videoWidth  || 640;
  canvas.height = video.videoHeight || 480;

  // Mirror (undo CSS mirror so saved image is natural)
  ctx.save();
  ctx.translate(canvas.width, 0);
  ctx.scale(-1, 1);
  ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
  ctx.restore();

  capturedImageData = canvas.toDataURL('image/png');
  stopCamera();
  showResultScreen();
}

// ========================================
//  SCREEN 3 → 4: RESULT
// ========================================
function showResultScreen() {
  showScreen('screen-result');

  const now = new Date();
  document.getElementById('photoDate').textContent =
    now.toLocaleDateString('vi-VN', { year: 'numeric', month: 'long', day: 'numeric' });

  // Small delay so screen is visible before canvas draws
  setTimeout(composeFinalPhoto, 400);
}

function composeFinalPhoto() {
  if (!capturedImageData) return;
  const finalCanvas = document.getElementById('finalCanvas');
  const ctx = finalCanvas.getContext('2d');

  const photo = new Image();
  photo.onload = () => {
    const W = photo.width;
    const H = photo.height;
    const PAD = 55;
    const BOTTOM = 55;

    finalCanvas.width  = W + PAD * 2;
    finalCanvas.height = H + PAD + BOTTOM;

    // BG gradient
    const bg = ctx.createLinearGradient(0, 0, finalCanvas.width, finalCanvas.height);
    bg.addColorStop(0,   '#FFE4EE');
    bg.addColorStop(0.5, '#EDE7FF');
    bg.addColorStop(1,   '#D4F1FF');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, finalCanvas.width, finalCanvas.height);

    // Outer border
    ctx.strokeStyle = '#FFB7C5';
    ctx.lineWidth = 6;
    roundRect(ctx, 8, 8, finalCanvas.width-16, finalCanvas.height-16, 14);
    ctx.stroke();

    // Inner border
    ctx.strokeStyle = '#C9B8FF';
    ctx.lineWidth = 2;
    roundRect(ctx, 16, 16, finalCanvas.width-32, finalCanvas.height-32, 10);
    ctx.stroke();

    // Draw photo
    ctx.save();
    roundRect(ctx, PAD, PAD, W, H, 8);
    ctx.clip();
    ctx.drawImage(photo, PAD, PAD, W, H);
    ctx.restore();

    // Caption text
    ctx.textAlign = 'center';
    ctx.font = '700 19px Nunito, sans-serif';
    ctx.fillStyle = '#8B5CF6';
    ctx.fillText('🎂 Happy Birthday Còi! Wish you all the best!! 🎂',
      finalCanvas.width / 2, finalCanvas.height - 18);

    // Corner emoji
    const corners = [
      { e: '🌸', x: 22, y: 32, ta: 'left' },
      { e: '🎀', x: finalCanvas.width-22, y: 32, ta: 'right' },
      { e: '💖', x: 22, y: finalCanvas.height-18, ta: 'left' },
      { e: '✨', x: finalCanvas.width-22, y: finalCanvas.height-18, ta: 'right' },
    ];
    ctx.font = '20px serif';
    corners.forEach(c => {
      ctx.textAlign = c.ta;
      ctx.fillText(c.e, c.x, c.y);
    });
  };
  photo.src = capturedImageData;
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + r);
  ctx.lineTo(x + w, y + h - r);
  ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  ctx.lineTo(x + r, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
}

// ========================================
//  DOWNLOAD
// ========================================
function downloadPhoto() {
  const canvas = document.getElementById('finalCanvas');
  const a = document.createElement('a');
  a.download = 'HappyBirthday_Coi_' + Date.now() + '.png';
  a.href = canvas.toDataURL('image/png');
  a.click();
}

// ========================================
//  RETAKE
// ========================================
function retakePhoto() {
  capturedImageData = null;
  showScreen('screen-camera');
  startCamera();
}

// ========================================
//  INIT
// ========================================
document.addEventListener('DOMContentLoaded', () => {
  createConfetti('confetti1');

  // Card click handler
  const cardScene = document.getElementById('screen-card');
  if (cardScene) {
    cardScene.addEventListener('click', handleCardClick);
  }

  // Init: hide non-cover spreads
  ['spread-inner', 'spread-final'].forEach(id => {
    const el = document.getElementById(id);
    if (el) el.classList.add('hidden');
  });
});
