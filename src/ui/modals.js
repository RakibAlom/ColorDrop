import {
  SPIN_PRIZES,
  STREAK_REWARDS,
} from '../data/catalog.js';
import { getTodayDateKey } from '../services/storage.js';
import { ICONS } from './icons.js';

export class ModalManager {
  constructor(rootEl, backdropEl, cardEl, adRootEl, adCardEl) {
    this.root = rootEl;
    this.backdrop = backdropEl;
    this.card = cardEl;
    this.adRoot = adRootEl;
    this.adCard = adCardEl;
    this.locked = false;
    this.closeTimer = null;

    this.backdrop.addEventListener('click', () => {
      if (!this.locked) this.close();
    });
  }

  open(html, { locked = false, extraClass = '' } = {}) {
    clearTimeout(this.closeTimer);
    this.locked = locked;
    this.root.classList.remove('modal-closing');
    this.card.className = `modal-card ${extraClass}`.trim();
    this.card.innerHTML = html;
    this.root.classList.remove('hidden');
    // Force smooth spring entry animation on GPU compositor
    this.root.classList.remove('modal-open');
    void this.root.offsetWidth;
    this.root.classList.add('modal-open');
  }

  close() {
    clearTimeout(this.closeTimer);
    this.locked = false;
    if (this.root.classList.contains('hidden')) return;
    this.root.classList.remove('modal-open');
    this.root.classList.add('modal-closing');
    this.closeTimer = setTimeout(() => {
      this.root.classList.add('hidden');
      this.root.classList.remove('modal-closing');
      this.card.innerHTML = '';
      this.card.className = 'modal-card';
    }, 170);
  }

  /**
   * 8-Slice Animated Lucky Spin Wheel (Daily Free Spin + Watch Ad Extra Spins)
   */
  openSpinWheel({ state, onSpinFree, onSpinAd }) {
    const today = getTodayDateKey();
    const hasFreeSpin = state.lastFreeSpinDate !== today;
    const extraLeft = Math.max(0, 3 - (state.extraSpinsUsedToday || 0));
    let isSpinning = false;
    let currentRot = 0;

    const sliceAngle = 360 / SPIN_PRIZES.length;
    const slicesSvg = SPIN_PRIZES.map((prize, idx) => {
      const startDeg = idx * sliceAngle - 90;
      const endDeg = startDeg + sliceAngle;
      const rad1 = (startDeg * Math.PI) / 180;
      const rad2 = (endDeg * Math.PI) / 180;
      const x1 = 150 + 132 * Math.cos(rad1);
      const y1 = 150 + 132 * Math.sin(rad1);
      const x2 = 150 + 132 * Math.cos(rad2);
      const y2 = 150 + 132 * Math.sin(rad2);
      const midDeg = idx * sliceAngle + sliceAngle / 2;

      return `
        <path d="M150,150 L${x1.toFixed(1)},${y1.toFixed(1)} A132,132 0 0,1 ${x2.toFixed(1)},${y2.toFixed(1)} Z"
              fill="${prize.color}" stroke="#FFF7D6" stroke-width="2.5"/>
        <g transform="rotate(${midDeg} 150 150)">
          <text x="150" y="54" text-anchor="middle" fill="#FFFFFF" font-size="16" font-weight="900">${prize.label}</text>
          <text x="150" y="72" text-anchor="middle" fill="#FFFBEB" font-size="10.5" font-weight="800">${prize.sub}</text>
        </g>
      `;
    }).join('');

    const studsSvg = Array.from({ length: 16 }, (_, i) => {
      const a = (i * 22.5 * Math.PI) / 180;
      const cx = 150 + 141 * Math.cos(a);
      const cy = 150 + 141 * Math.sin(a);
      return `<circle cx="${cx.toFixed(1)}" cy="${cy.toFixed(1)}" r="4.2" fill="${i % 2 === 0 ? '#FFFBEB' : '#FDE047'}"/>`;
    }).join('');

    this.open(
      `
      <div class="studio-ribbon-top">Lucky Spin</div>
      <button class="studio-close-x" id="m-close">✕</button>

      <div class="spin-stage">
        <div class="spin-pointer">▼</div>
        <div class="spin-wheel-rotator" id="spin-wheel-rotator">
          <svg viewBox="0 0 300 300" class="spin-wheel-svg">
            <circle cx="150" cy="150" r="147" fill="#D97706" stroke="#FDE047" stroke-width="4"/>
            ${studsSvg}
            ${slicesSvg}
            <circle cx="150" cy="150" r="24" fill="#FDE047" stroke="#92400E" stroke-width="4"/>
            <text x="150" y="155" text-anchor="middle" fill="#78350F" font-size="11" font-weight="900">SPIN</text>
          </svg>
        </div>
      </div>

      <div class="spin-result-banner" id="spin-result-banner">
        ${hasFreeSpin ? 'Your Daily Free Spin is Ready!' : `Extra Ad Spins Left Today: ${extraLeft}/3`}
      </div>

      <div class="btn-row" style="flex-direction:column;">
        ${
          hasFreeSpin
            ? `<button class="btn-green-3d" id="spin-free-btn">SPIN FREE NOW</button>`
            : `<button class="btn-orange-3d" id="spin-ad-btn" ${extraLeft <= 0 ? 'disabled' : ''}>
                 <span class="btn-ico-sm">${ICONS.adVideo}</span>
                 <span>${extraLeft > 0 ? `Watch Ad • Spin Again (${extraLeft} left)` : 'Come Back Tomorrow!'}</span>
               </button>`
        }
      </div>
    `,
      { extraClass: 'studio-popup' }
    );

    const closeBtn = this.card.querySelector('#m-close');
    closeBtn.onclick = () => {
      if (!isSpinning) this.close();
    };

    const runWheel = async (triggerFn) => {
      if (isSpinning) return;
      isSpinning = true;
      this.locked = true;
      const prizeIdx = await triggerFn();
      if (prizeIdx === null || prizeIdx === undefined) {
        isSpinning = false;
        this.locked = false;
        return;
      }

      const targetSliceCenter = prizeIdx * sliceAngle + sliceAngle / 2;
      const landingOffset = (360 - targetSliceCenter + 360) % 360;
      currentRot += 360 * 5 + landingOffset - (currentRot % 360);

      const rotEl = this.card.querySelector('#spin-wheel-rotator');
      const resEl = this.card.querySelector('#spin-result-banner');
      if (rotEl) {
        rotEl.style.transform = `rotate(${currentRot}deg)`;
      }

      setTimeout(() => {
        const prize = SPIN_PRIZES[prizeIdx];
        if (resEl) {
          resEl.innerHTML = `🎉 You Won <strong>${prize.label} ${prize.sub}</strong>!`;
          resEl.classList.add('won');
        }
        isSpinning = false;
        this.locked = false;
        setTimeout(() => {
          if (!this.root.classList.contains('hidden')) {
            this.openSpinWheel({ state, onSpinFree, onSpinAd });
          }
        }, 1250);
      }, 3600);
    };

    const freeBtn = this.card.querySelector('#spin-free-btn');
    if (freeBtn) {
      freeBtn.onclick = () => {
        freeBtn.disabled = true;
        runWheel(onSpinFree);
      };
    }

    const adBtn = this.card.querySelector('#spin-ad-btn');
    if (adBtn && extraLeft > 0) {
      adBtn.onclick = () => {
        adBtn.disabled = true;
        runWheel(onSpinAd);
      };
    }
  }

  /**
   * 7-Day Daily Bonus Calendar
   */
  openStreak({ state, onClaimStreak, onDoubleStreak }) {
    const today = getTodayDateKey();
    const canClaim = state.lastStreakClaimDate !== today;
    const activeDay = Math.min(7, state.dailyStreakCount || 1);

    const grid = STREAK_REWARDS.map((r) => {
      const claimed = r.day < activeDay || (r.day === activeDay && !canClaim);
      const isToday = r.day === activeDay && canClaim;
      return `
        <div class="cream-streak-card ${claimed ? 'claimed' : ''} ${isToday ? 'today' : ''} ${r.day === 7 ? 'wide' : ''}">
          <div class="streak-day-tag">Day ${r.day}</div>
          <div class="streak-coin-ico">${r.day === 7 ? ICONS.chestGold : ICONS.coin}</div>
          <div class="streak-val">${r.label}</div>
          ${claimed ? '<div class="streak-done-mark">✓ Claimed</div>' : ''}
        </div>
      `;
    }).join('');

    this.open(
      `
      <div class="studio-ribbon-top">7-Day Bonus</div>
      <button class="studio-close-x" id="m-close">✕</button>
      <div class="cream-streak-grid">${grid}</div>
      <div class="btn-row" style="flex-direction:column;">
        <button class="btn-green-3d" id="claim-streak-btn" ${canClaim ? '' : 'disabled'}>
          ${canClaim ? `Claim Day ${activeDay} Bonus` : 'Come Back Tomorrow!'}
        </button>
        ${
          canClaim && onDoubleStreak
            ? `<button class="btn-orange-3d" id="double-streak-btn">
                 <span class="btn-ico-sm">${ICONS.adVideo}</span>
                 <span>Watch Ad • Claim 2x Bonus</span>
               </button>`
            : ''
        }
      </div>
    `,
      { extraClass: 'studio-popup' }
    );

    this.card.querySelector('#m-close').onclick = () => this.close();
    const claimBtn = this.card.querySelector('#claim-streak-btn');
    if (canClaim && claimBtn) {
      claimBtn.onclick = () => {
        onClaimStreak(1);
        this.openStreak({ state, onClaimStreak, onDoubleStreak });
      };
    }
    const dblBtn = this.card.querySelector('#double-streak-btn');
    if (canClaim && dblBtn && onDoubleStreak) {
      dblBtn.onclick = async () => {
        dblBtn.disabled = true;
        const ok = await onDoubleStreak();
        if (ok) {
          this.openStreak({ state, onClaimStreak, onDoubleStreak });
        } else {
          dblBtn.disabled = false;
        }
      };
    }
  }

  /**
   * Daily Quests Modal
   */
  openQuests({ state, onClaimQuest }) {
    const quests = state.dailyMissions?.quests || [];
    const listHtml = quests
      .map((q) => {
        const pct = Math.min(100, Math.round((q.progress / q.target) * 100));
        const ready = q.progress >= q.target && !q.claimed;
        return `
          <div class="cream-card-row">
            <div class="cream-row-top">
              <strong>${q.title}</strong>
              <span class="reward-chip">+${q.reward} Coins</span>
            </div>
            <div class="cream-progress-track">
              <div class="cream-progress-fill" style="width:${pct}%"></div>
            </div>
            <div class="cream-row-top" style="margin-top:4px;">
              <span class="cream-muted">${q.progress} / ${q.target}</span>
              ${
                q.claimed
                  ? '<span class="claimed-pill">✓ Claimed</span>'
                  : ready
                    ? `<button class="btn-green-3d sm" data-claim-quest="${q.id}">Claim</button>`
                    : '<span class="cream-muted">In Progress</span>'
              }
            </div>
          </div>
        `;
      })
      .join('');

    this.open(
      `
      <div class="studio-ribbon-top">Daily Quests</div>
      <button class="studio-close-x" id="m-close">✕</button>
      <div class="cream-list-stack">${listHtml}</div>
    `,
      { extraClass: 'studio-popup' }
    );

    this.card.querySelector('#m-close').onclick = () => this.close();
    this.card.querySelectorAll('[data-claim-quest]').forEach((btn) => {
      btn.onclick = () => {
        onClaimQuest(btn.dataset.claimQuest);
        this.openQuests({ state, onClaimQuest });
      };
    });
  }

  /**
   * Daily Puzzle Calendar Modal
   */
  openDailyCalendar({ state, onSelectDate }) {
    const now = new Date();
    const year = now.getFullYear();
    const month = now.getMonth();
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    const todayNum = now.getDate();
    const monthName = now.toLocaleString('en-US', { month: 'long', year: 'numeric' });
    const completedSet = new Set(state.dailyCalendarCompleted || []);

    let monthDone = 0;
    const cells = [];
    for (let d = 1; d <= daysInMonth; d++) {
      const key = `${year}-${String(month + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
      const isDone = completedSet.has(key);
      if (isDone) monthDone++;
      const isFuture = d > todayNum;
      const isToday = d === todayNum;
      cells.push(`
        <button
          class="cal-day ${isDone ? 'done' : ''} ${isToday ? 'today' : ''} ${isFuture ? 'future' : ''}"
          data-cal-date="${key}"
          ${isFuture ? 'disabled' : ''}
        >
          ${isDone ? '✓' : d}
        </button>
      `);
    }

    const trophyPct = Math.round((monthDone / daysInMonth) * 100);
    this.open(
      `
      <div class="studio-ribbon-top">Daily Challenge</div>
      <button class="studio-close-x" id="m-close">✕</button>
      <div class="cream-card-row">
        <div class="cream-row-top">
          <strong>${monthName}</strong>
          <span class="reward-chip">${monthDone} / ${daysInMonth} Solved</span>
        </div>
        <div class="cream-progress-track"><div class="cream-progress-fill" style="width:${trophyPct}%"></div></div>
        <div class="calendar-grid">${cells.join('')}</div>
      </div>
      <button class="btn-green-3d" id="play-today-cal">Play Today's Puzzle</button>
    `,
      { extraClass: 'studio-popup' }
    );

    this.card.querySelector('#m-close').onclick = () => this.close();
    this.card.querySelector('#play-today-cal').onclick = () => {
      this.close();
      onSelectDate(getTodayDateKey());
    };
    this.card.querySelectorAll('[data-cal-date]').forEach((btn) => {
      btn.onclick = () => {
        this.close();
        onSelectDate(btn.dataset.calDate);
      };
    });
  }

  /**
   * Celebration Level Complete Modal (modeled after UI Examples CONGRATULATION! screen)
   */
  openLevelComplete({
    levelConfig,
    baseCoins,
    starsEarned = 3,
    bestCombo,
    moves,
    totalSolved,
    onDoubleCoins,
    onNextLevel,
    onReplay,
    onGoHome,
  }) {
    let doubled = false;
    const starsHtml = [1, 2, 3]
      .map(
        (s) =>
          `<span class="win-star ${s <= starsEarned ? 'lit' : ''}" style="animation-delay:${(s - 1) * 140}ms">★</span>`
      )
      .join('');

    this.open(
      `
      <div class="congrats-arch">CONGRATULATION!</div>
      <div class="win-medallion">
        <div class="win-medallion-ico">${ICONS.trophy}</div>
        <div class="win-ribbon-sub">
          ${levelConfig.mode === 'daily' ? 'Daily Cleared!' : `Level ${levelConfig.level} Complete`}
        </div>
      </div>
      <div class="win-stars-row">${starsHtml}</div>

      <div class="cream-card-row" style="margin-bottom:12px;">
        <div class="cream-row-top">
          <span>Moves Used</span>
          <strong>${moves}</strong>
        </div>
        <div class="cream-row-top" style="margin-top:4px;">
          <span>Total Passed</span>
          <strong>${totalSolved}</strong>
        </div>
        ${
          bestCombo >= 2
            ? `<div class="cream-row-top" style="margin-top:4px;"><span>Best Flow Combo</span><strong style="color:#ea580c;">${bestCombo}x</strong></div>`
            : ''
        }
        <div class="cream-row-top" style="margin-top:6px;padding-top:6px;border-top:1px dashed rgba(120,60,15,0.2);">
          <strong>Reward Earned</strong>
          <strong id="lc-coins-val" style="color:#d97706;font-size:16px;">+${baseCoins} Coins</strong>
        </div>
      </div>

      <div class="win-cta-pair">
        <button class="btn-green-3d" id="lc-next-btn">
          ${levelConfig.mode === 'daily' ? 'Continue →' : `Next Lv ${levelConfig.level + 1}`}
        </button>
        <button class="btn-orange-3d" id="lc-double-btn">
          <span class="btn-ico-sm">${ICONS.adVideo}</span>
          <span>2x (+${baseCoins})</span>
        </button>
      </div>

      <div class="btn-row" style="margin-top:10px;">
        <button class="btn-blue-3d sm" id="lc-replay-btn">Replay</button>
        <button class="btn-blue-3d sm" id="lc-home-btn">Level Map</button>
      </div>
    `,
      { locked: true, extraClass: 'studio-popup win-popup' }
    );

    const doubleBtn = this.card.querySelector('#lc-double-btn');
    const coinsEl = this.card.querySelector('#lc-coins-val');
    doubleBtn.onclick = async () => {
      if (doubled) return;
      doubleBtn.disabled = true;
      doubleBtn.innerHTML = '<span>Loading Ad...</span>';
      const ok = await onDoubleCoins(baseCoins);
      if (ok) {
        doubled = true;
        coinsEl.textContent = `+${baseCoins * 2} Coins (2x!)`;
        doubleBtn.innerHTML = '<span>✓ 2x Claimed!</span>';
      } else {
        doubleBtn.disabled = false;
        doubleBtn.innerHTML = `<span class="btn-ico-sm">${ICONS.adVideo}</span><span>2x (+${baseCoins})</span>`;
      }
    };

    this.card.querySelector('#lc-next-btn').onclick = () => {
      this.close();
      onNextLevel();
    };
    this.card.querySelector('#lc-replay-btn').onclick = () => {
      this.close();
      if (onReplay) onReplay();
    };
    this.card.querySelector('#lc-home-btn').onclick = () => {
      this.close();
      onGoHome();
    };
  }

  /**
   * Out-of-Moves Rescue Popup (matching UI Examples "No Time Left / Stuck" modal)
   */
  openStuckModal({
    coinCost = 300,
    currentCoins = 0,
    extraAdded = 0,
    onWatchAdTube,
    onBuyCoinTube,
    onAddTube,
    onShuffle,
    onUndo,
    onRestart,
  }) {
    const canAddMore = extraAdded < 2;
    const canAfford = currentCoins >= coinCost;
    this.open(
      `
      <div class="studio-ribbon-top" style="background:linear-gradient(180deg,#f59e0b,#b45309);">⚠️ No Moves Left</div>
      <button class="studio-close-x" id="m-close">✕</button>
      <div class="cream-card-row" style="text-align:center;margin-bottom:12px;">
        <div style="font-size:36px;margin-bottom:4px;">🧪</div>
        <strong style="font-size:16px;">No Matching Pours Available!</strong>
        <p class="cream-muted" style="margin:5px 0 0;font-size:12.5px;line-height:1.45;">
          ${
            canAddMore
              ? 'Add <strong>+1 Extra Empty Bottle</strong> with a quick Ad or Coins, or Shuffle / Undo to keep going!'
              : 'Use <strong>Shuffle</strong>, <strong>Undo</strong>, or <strong>Restart</strong> to beat this level!'
          }
        </p>
      </div>
      <div class="btn-row" style="flex-direction:column;gap:8px;">
        ${
          canAddMore
            ? `
              <button class="btn-orange-3d" id="st-add-tube-ad">
                <span class="btn-ico-sm">${ICONS.adVideo}</span>
                <span>Watch Ad • Free +1 Bottle</span>
              </button>
              <button class="btn-green-3d" id="st-add-tube-coin" ${canAfford ? '' : 'disabled'}>
                <span>🪙 Add +1 Bottle • ${coinCost.toLocaleString()} Coins</span>
              </button>
            `
            : ''
        }
        <div class="btn-row" style="margin-top:0;">
          <button class="btn-blue-3d sm" id="st-shuffle">🔀 Shuffle</button>
          <button class="btn-blue-3d sm" id="st-undo">↩️ Undo</button>
          <button class="btn-blue-3d sm" id="st-restart">🔄 Restart</button>
        </div>
      </div>
    `,
      { extraClass: 'studio-popup' }
    );

    this.card.querySelector('#m-close').onclick = () => this.close();
    const adBtn = this.card.querySelector('#st-add-tube-ad');
    if (adBtn) {
      adBtn.onclick = () => {
        this.close();
        if (onWatchAdTube) onWatchAdTube();
        else if (onAddTube) onAddTube();
      };
    }
    const coinBtn = this.card.querySelector('#st-add-tube-coin');
    if (coinBtn && canAfford) {
      coinBtn.onclick = () => {
        this.close();
        if (onBuyCoinTube) onBuyCoinTube();
        else if (onAddTube) onAddTube();
      };
    }
    this.card.querySelector('#st-shuffle').onclick = () => {
      this.close();
      if (onShuffle) onShuffle();
    };
    this.card.querySelector('#st-undo').onclick = () => {
      this.close();
      if (onUndo) onUndo();
    };
    this.card.querySelector('#st-restart').onclick = () => {
      this.close();
      if (onRestart) onRestart();
    };
  }

  /**
   * Dual Auth Modal: Google Sign-In, Email/Password Login, Register, Forgot Password & Code Reset
   */
  openAuthModal({
    mode = 'login',
    onLoginEmail,
    onRegisterEmail,
    onLoginGoogle,
    onForgotPassword,
    onResetPassword,
  }) {
    const renderMode = (m, feedback = '', resetEmail = '') => {
      const titleMap = {
        login: 'Cloud Sign In',
        register: 'Create Account',
        forgot: 'Forgot Password',
        reset: 'Reset Password',
      };

      let formHtml = '';
      if (m === 'login') {
        formHtml = `
          <button class="btn-google-3d" id="auth-google-btn">
            <span class="btn-ico-sm">${ICONS.google}</span>
            <span>Continue with Google</span>
          </button>
          <div class="auth-divider"><span>OR EMAIL & PASSWORD</span></div>
          <input class="studio-input" id="auth-email" type="email" placeholder="Email address" autocomplete="email" />
          <input class="studio-input" id="auth-pass" type="password" placeholder="Password" autocomplete="current-password" />
          <button class="btn-green-3d" id="auth-submit-btn">Sign In & Sync Save</button>
          <div class="auth-links-row">
            <button class="link-btn" id="go-forgot">Forgot Password?</button>
            <button class="link-btn" id="go-register">Create Account</button>
          </div>
        `;
      } else if (m === 'register') {
        formHtml = `
          <input class="studio-input" id="auth-name" type="text" placeholder="Display Name" maxlength="24" />
          <input class="studio-input" id="auth-email" type="email" placeholder="Email address" autocomplete="email" />
          <input class="studio-input" id="auth-pass" type="password" placeholder="Password (min 6 chars)" autocomplete="new-password" />
          <button class="btn-green-3d" id="auth-submit-btn">Register & Backup Save</button>
          <div class="auth-links-row">
            <button class="link-btn" id="go-login">Already have an account? Sign In</button>
          </div>
        `;
      } else if (m === 'forgot') {
        formHtml = `
          <p class="cream-muted" style="margin:0 0 8px;">Enter your email to receive a 6-digit password reset code.</p>
          <input class="studio-input" id="auth-email" type="email" placeholder="Your account email" value="${resetEmail}" />
          <button class="btn-orange-3d" id="auth-submit-btn">Send Reset Code</button>
          <div class="auth-links-row">
            <button class="link-btn" id="go-reset">Have a code? Enter Reset Code</button>
            <button class="link-btn" id="go-login">Back to Sign In</button>
          </div>
        `;
      } else if (m === 'reset') {
        formHtml = `
          <input class="studio-input" id="auth-email" type="email" placeholder="Email address" value="${resetEmail}" />
          <input class="studio-input" id="auth-code" type="text" placeholder="6-digit Reset Code" maxlength="8" />
          <input class="studio-input" id="auth-pass" type="password" placeholder="New Password (min 6 chars)" />
          <button class="btn-green-3d" id="auth-submit-btn">Update Password</button>
          <div class="auth-links-row">
            <button class="link-btn" id="go-login">Back to Sign In</button>
          </div>
        `;
      }

      this.open(
        `
        <div class="studio-ribbon-top">${titleMap[m] || 'Account'}</div>
        <button class="studio-close-x" id="m-close">✕</button>
        <div class="cream-card-row">
          <div class="cream-muted" style="font-size:11.5px;margin-bottom:10px;text-align:center;">
            Guests play offline via local storage. Sign in to sync levels, coins, and rank globally on <strong>colordrop.rakibalom.com</strong>.
          </div>
          ${feedback ? `<div class="auth-feedback">${feedback}</div>` : ''}
          <div class="auth-form-stack">${formHtml}</div>
        </div>
      `,
        { extraClass: 'studio-popup' }
      );

      this.card.querySelector('#m-close').onclick = () => this.close();
      const goLogin = this.card.querySelector('#go-login');
      const goReg = this.card.querySelector('#go-register');
      const goForgot = this.card.querySelector('#go-forgot');
      const goReset = this.card.querySelector('#go-reset');
      if (goLogin) goLogin.onclick = () => renderMode('login');
      if (goReg) goReg.onclick = () => renderMode('register');
      if (goForgot) goForgot.onclick = () => renderMode('forgot');
      if (goReset) goReset.onclick = () => renderMode('reset', '', resetEmail);

      const gBtn = this.card.querySelector('#auth-google-btn');
      if (gBtn) {
        gBtn.onclick = async () => {
          gBtn.disabled = true;
          const res = await onLoginGoogle();
          if (res?.ok) {
            this.close();
          } else {
            renderMode('login', res?.error || 'Google Sign-In cancelled');
          }
        };
      }

      const subBtn = this.card.querySelector('#auth-submit-btn');
      if (subBtn) {
        subBtn.onclick = async () => {
          const email = this.card.querySelector('#auth-email')?.value?.trim() || '';
          const pass = this.card.querySelector('#auth-pass')?.value || '';
          const name = this.card.querySelector('#auth-name')?.value?.trim() || '';
          const code = this.card.querySelector('#auth-code')?.value?.trim() || '';
          subBtn.disabled = true;

          if (m === 'login') {
            const res = await onLoginEmail({ email, password: pass });
            if (res?.ok) this.close();
            else renderMode('login', res?.error || 'Invalid credentials');
          } else if (m === 'register') {
            const res = await onRegisterEmail({ name, email, password: pass });
            if (res?.ok) this.close();
            else renderMode('register', res?.error || 'Registration failed');
          } else if (m === 'forgot') {
            const res = await onForgotPassword({ email });
            if (res?.ok) renderMode('reset', res.message || 'Reset code sent! Check your email.', email);
            else renderMode('forgot', res?.error || 'Unable to send reset code', email);
          } else if (m === 'reset') {
            const res = await onResetPassword({ email, code, newPassword: pass });
            if (res?.ok) renderMode('login', 'Password updated! Please sign in.');
            else renderMode('reset', res?.error || 'Invalid or expired code', email);
          }
        };
      }
    };

    renderMode(mode);
  }

  /**
   * Clean Player Settings Modal (AdMob status & diagnostics are Admin-only!)
   */
  openSettings({
    state,
    onSettingsChange,
    onManagePrivacy,
    onShowPrivacyPolicy,
    onRateApp,
  }) {
    const s = state.settings;

    this.open(
      `
      <div class="studio-ribbon-top">Settings</div>
      <button class="studio-close-x" id="m-close">✕</button>

      <div class="cream-list-stack">
        <div class="cream-card-row">
          <div class="cream-row-top">
            <div class="set-lbl-wrap"><span class="set-ico">${ICONS.music}</span><strong>Music</strong></div>
            <button class="toggle-switch ${s.bgmEnabled ? 'on' : ''}" id="set-bgm-toggle"></button>
          </div>
          <input type="range" class="range-slider" id="set-bgm-vol" min="0" max="1" step="0.05" value="${s.bgmVolume}" />
        </div>

        <div class="cream-card-row">
          <div class="cream-row-top">
            <div class="set-lbl-wrap"><span class="set-ico">${s.sfxEnabled ? ICONS.sound : ICONS.soundMuted}</span><strong>Sound Effects</strong></div>
            <button class="toggle-switch ${s.sfxEnabled ? 'on' : ''}" id="set-sfx-toggle"></button>
          </div>
          <input type="range" class="range-slider" id="set-sfx-vol" min="0" max="1" step="0.05" value="${s.sfxVolume}" />
        </div>

        <div class="cream-card-row">
          <div class="cream-row-top">
            <div class="set-lbl-wrap"><span class="set-ico">${ICONS.vibrate}</span><strong>Haptics</strong></div>
            <button class="toggle-switch ${s.hapticsEnabled ? 'on' : ''}" id="set-haptics-toggle"></button>
          </div>
        </div>

        <div class="cream-card-row">
          <div class="cream-row-top">
            <div class="set-lbl-wrap"><span class="set-ico">${ICONS.eye}</span><strong>Colorblind Symbols</strong></div>
            <button class="toggle-switch ${s.colorblindMode ? 'on' : ''}" id="set-cb-toggle"></button>
          </div>
        </div>

        <div class="cream-card-row">
          <div class="cream-row-top">
            <div class="set-lbl-wrap"><span class="set-ico">${ICONS.bolt}</span><strong>Fast Pour (1.5x)</strong></div>
            <button class="toggle-switch ${s.fastAnimations ? 'on' : ''}" id="set-fast-toggle"></button>
          </div>
        </div>

        <div class="cream-card-row">
          <div class="cream-row-top">
            <div class="set-lbl-wrap"><span class="set-ico">${ICONS.star}</span><strong>Ambient Effects (Particles)</strong></div>
            <button class="toggle-switch ${s.ambientEffectsEnabled ? 'on' : ''}" id="set-fx-toggle"></button>
          </div>
        </div>
      </div>

      <div class="btn-row" style="margin-top:12px;">
        <button class="btn-blue-3d sm" id="set-privacy-ads">Ad Consent</button>
        <button class="btn-blue-3d sm" id="set-policy">Privacy Policy</button>
        <button class="btn-blue-3d sm" id="set-rate">Rate App</button>
      </div>
    `,
      { extraClass: 'studio-popup' }
    );

    this.card.querySelector('#m-close').onclick = () => this.close();
    const bindToggle = (id, key) => {
      const btn = this.card.querySelector(id);
      btn.onclick = () => {
        s[key] = !s[key];
        btn.classList.toggle('on', s[key]);
        onSettingsChange();
      };
    };
    bindToggle('#set-bgm-toggle', 'bgmEnabled');
    bindToggle('#set-sfx-toggle', 'sfxEnabled');
    bindToggle('#set-haptics-toggle', 'hapticsEnabled');
    bindToggle('#set-cb-toggle', 'colorblindMode');
    bindToggle('#set-fast-toggle', 'fastAnimations');
    bindToggle('#set-fx-toggle', 'ambientEffectsEnabled');

    this.card.querySelector('#set-bgm-vol').oninput = (e) => {
      s.bgmVolume = parseFloat(e.target.value);
      onSettingsChange();
    };
    this.card.querySelector('#set-sfx-vol').oninput = (e) => {
      s.sfxVolume = parseFloat(e.target.value);
      onSettingsChange();
    };
    this.card.querySelector('#set-privacy-ads').onclick = () => onManagePrivacy();
    this.card.querySelector('#set-policy').onclick = () => onShowPrivacyPolicy();
    this.card.querySelector('#set-rate').onclick = () => onRateApp();
  }

  /**
   * 2-Way +1 Empty Bottle Modal (Watch Rewarded Ad OR Pay Coins!)
   */
  openAddTubeModal({ coinCost, currentCoins, extraAdded = 0, onWatchAd, onBuyCoins }) {
    const canAfford = currentCoins >= coinCost;
    this.open(
      `
      <div class="studio-ribbon-top">Add +1 Bottle</div>
      <button class="studio-close-x" id="m-close">✕</button>
      <div class="cream-card-row" style="text-align:center;margin-bottom:12px;">
        <div style="width:42px;height:42px;margin:0 auto 6px;">${ICONS.addTube}</div>
        <strong>Need an Extra Empty Bottle?</strong>
        <p class="cream-muted" style="margin:4px 0 0;font-size:12px;">
          Choose how to unlock <strong>+1 Empty Bottle</strong> (${extraAdded}/2 used this level).
        </p>
      </div>
      <div class="btn-row" style="flex-direction:column;">
        <button class="btn-orange-3d" id="add-tube-ad-btn">
          <span class="btn-ico-sm">${ICONS.adVideo}</span>
          <span>Watch Ad • Free +1 Bottle</span>
        </button>
        <button class="btn-green-3d" id="add-tube-coin-btn" ${canAfford ? '' : 'disabled'}>
          <span>🪙 Buy Instantly • ${coinCost.toLocaleString()} Coins</span>
        </button>
        ${
          !canAfford
            ? `<div style="text-align:center;font-size:11px;color:#fef08a;font-weight:700;">You have ${currentCoins.toLocaleString()} Coins (need ${coinCost.toLocaleString()})</div>`
            : ''
        }
      </div>
    `,
      { extraClass: 'studio-popup' }
    );

    this.card.querySelector('#m-close').onclick = () => this.close();
    this.card.querySelector('#add-tube-ad-btn').onclick = () => {
      this.close();
      if (onWatchAd) onWatchAd();
    };
    const coinBtn = this.card.querySelector('#add-tube-coin-btn');
    if (canAfford && coinBtn) {
      coinBtn.onclick = () => {
        this.close();
        if (onBuyCoins) onBuyCoins();
      };
    }
  }

  /**
   * Premium High-Coin Magic Boosters Popup (🔑 Break Seal + 🪄 Color Magnet — Coin/Token ONLY, never trivialized by free ads!)
   */
  openMagicBoostersModal({
    unlockTokens = 0,
    magnetTokens = 0,
    unlockCoinCost = 1500,
    magnetCoinCost = 2500,
    currentCoins = 0,
    hasLocks = false,
    onUseUnlock,
    onUseMagnet,
  }) {
    const canUnlock = hasLocks && (unlockTokens > 0 || currentCoins >= unlockCoinCost);
    const canMagnet = magnetTokens > 0 || currentCoins >= magnetCoinCost;

    this.open(
      `
      <div class="studio-ribbon-top" style="background:linear-gradient(180deg,#ec4899,#9d174d);">✨ Magic Boosters</div>
      <button class="studio-close-x" id="m-close">✕</button>
      <div class="cream-list-stack">
        <div class="cream-card-row">
          <div class="cream-row-top" style="margin-bottom:8px;">
            <div>
              <strong>🔑 Break Seal (${unlockTokens} owned)</strong>
              <div class="cream-muted">Instantly unlock 1 Rope Veil or Vine Lock on Boss levels.</div>
            </div>
          </div>
          <button class="btn-orange-3d sm" id="mb-unlock-btn" ${canUnlock ? '' : 'disabled'}>
            ${
              !hasLocks
                ? 'No Locked Bottles Here'
                : unlockTokens > 0
                  ? 'Use 1 Key • Unlock Now'
                  : `🪙 Unlock Seal • ${unlockCoinCost.toLocaleString()} Coins`
            }
          </button>
        </div>

        <div class="cream-card-row">
          <div class="cream-row-top" style="margin-bottom:8px;">
            <div>
              <strong>🪄 Color Magnet (${magnetTokens} owned)</strong>
              <div class="cream-muted">Gathers &amp; seals 1 complete color bottle automatically.</div>
            </div>
          </div>
          <button class="btn-green-3d sm" id="mb-magnet-btn" ${canMagnet ? '' : 'disabled'}>
            ${
              magnetTokens > 0
                ? 'Use 1 Magnet • Sort 1 Color'
                : `🪙 Color Magnet • ${magnetCoinCost.toLocaleString()} Coins`
            }
          </button>
        </div>

        <div style="text-align:center;font-size:11.5px;color:#fef08a;font-weight:800;margin-top:2px;">
          🪙 Balance: ${currentCoins.toLocaleString()} Coins • Buy bulk packs in Shop → Boosts
        </div>
      </div>
    `,
      { extraClass: 'studio-popup' }
    );

    this.card.querySelector('#m-close').onclick = () => this.close();
    const uBtn = this.card.querySelector('#mb-unlock-btn');
    if (uBtn && canUnlock) {
      uBtn.onclick = () => {
        this.close();
        if (onUseUnlock) onUseUnlock();
      };
    }
    const mBtn = this.card.querySelector('#mb-magnet-btn');
    if (mBtn && canMagnet) {
      mBtn.onclick = () => {
        this.close();
        if (onUseMagnet) onUseMagnet();
      };
    }
  }

  /**
   * 🎁 Invite & Earn (100% Verified Active Friend Referral System)
   */
  openInviteModal({ data, isSignedIn, pendingRefCode = '', onOpenSignIn, onApplyCode, onShare, onCopy }) {
    if (!isSignedIn) {
      this.open(
        `
        <div class="studio-ribbon-top">🎁 Invite &amp; Earn</div>
        <button class="studio-close-x" id="m-close">✕</button>
        <div class="cream-card-row" style="text-align:center;margin-bottom:12px;">
          <div style="font-size:40px;margin-bottom:4px;">🎁</div>
          <strong style="font-size:16px;">Invite Friends &amp; Earn 1,000+ Coins!</strong>
          <p class="cream-muted" style="margin:6px 0 8px;font-size:12.5px;line-height:1.45;">
            Sign in with Google or Email to unlock your personal Invite Link. When each friend joins and passes <strong>Level 3 (100% Active)</strong>, you earn <strong>+1,000 Coins + Boosters</strong> and they get <strong>+500 Welcome Coins</strong>!
          </p>
          ${
            pendingRefCode
              ? `<div style="background:#dcfce7;border:1.5px solid #22c55e;border-radius:10px;padding:7px;font-size:12px;color:#166534;font-weight:800;">✓ Friend Invite Code Detected: ${pendingRefCode} (Sign in to activate!)</div>`
              : ''
          }
        </div>
        <button class="btn-green-3d" id="inv-signin-btn">Sign In / Google to Unlock</button>
      `,
        { extraClass: 'studio-popup' }
      );
      this.card.querySelector('#m-close').onclick = () => this.close();
      this.card.querySelector('#inv-signin-btn').onclick = () => {
        this.close();
        if (onOpenSignIn) onOpenSignIn();
      };
      return;
    }

    const cfg = data?.config || { required_levels: 3, inviter_coins: 1000, invitee_coins: 500 };
    const stats = data?.stats || { qualified_count: 0, pending_count: 0, total_earned: 0 };
    const code = data?.referral_code || 'CD-SYNC';
    const shareUrl = data?.share_url || `https://colordrop.rakibalom.com/?ref=${code}`;
    const friends = Array.isArray(data?.friends) ? data.friends : [];
    const myRef = data?.my_referral || null;
    const canApply = Boolean(data?.can_apply_code);

    const nextMilestone = stats.qualified_count < 3 ? 3 : 10;
    const milestonePct = Math.min(100, Math.round((stats.qualified_count / nextMilestone) * 100));
    const milestoneLabel =
      nextMilestone === 3
        ? `3 Active Friends → +3,000 Bonus Coins`
        : `10 Active Friends → 7-Day VIP Ad-Free!`;

    const friendsHtml =
      friends.length === 0
        ? `<div class="cream-muted" style="text-align:center;padding:6px 0;">No invited friends yet. Share your link to start earning!</div>`
        : friends
            .map(
              (f) => `
            <div style="display:flex;justify-content:space-between;align-items:center;padding:6px 0;border-bottom:1px solid rgba(120,53,15,0.12);font-size:12px;">
              <div>
                <strong>${f.name}</strong>
                <div class="cream-muted" style="font-size:10.5px;">${f.status === 'qualified' ? `Active • ${f.date}` : `Playing: ${f.levels_done}/${f.required_levels} Levels`}</div>
              </div>
              <span style="font-weight:900;color:${f.status === 'qualified' ? '#15803d' : '#b45309'};">
                ${f.status === 'qualified' ? `✅ +${Number(f.reward_coins).toLocaleString()}c` : '⏳ Pending'}
              </span>
            </div>`
            )
            .join('');

    this.open(
      `
      <div class="studio-ribbon-top">🎁 Invite &amp; Earn</div>
      <button class="studio-close-x" id="m-close">✕</button>

      <div class="cream-list-stack">
        <div class="cream-card-row" style="text-align:center;">
          <strong style="font-size:14.5px;color:#581c87;">Earn +${Number(cfg.inviter_coins).toLocaleString()} Coins + Boosters!</strong>
          <div class="cream-muted" style="margin:4px 0 8px;font-size:11.5px;line-height:1.4;">
            Share your link. When a friend joins on their device &amp; passes <strong>Level ${cfg.required_levels}</strong> (100% Active), you get <strong>+${Number(cfg.inviter_coins).toLocaleString()} Coins + 1 Hint + 1 Shuffle</strong> and they get <strong>+${Number(cfg.invitee_coins).toLocaleString()} Coins</strong>!
          </div>

          <div style="display:flex;align-items:center;justify-content:space-between;gap:6px;background:#ffffff;border:2px dashed #7c3aed;border-radius:12px;padding:7px 10px;margin-bottom:8px;">
            <strong style="font-size:17px;letter-spacing:0.08em;color:#4c1d95;">${code}</strong>
            <button class="btn-blue-3d sm" id="inv-copy-code" style="width:auto;padding:6px 12px;">Copy</button>
          </div>

          <div class="btn-row" style="margin-top:0;">
            <button class="btn-green-3d sm" id="inv-share-native">📤 Share Invite Link</button>
            <button class="btn-orange-3d sm" id="inv-share-wa" style="width:auto;min-width:104px;">💬 WhatsApp</button>
          </div>
        </div>

        <div class="cream-card-row">
          <div class="cream-row-top">
            <strong>🏆 Milestone Bonus</strong>
            <span class="reward-chip">${stats.qualified_count} / ${nextMilestone} Active</span>
          </div>
          <div class="cream-muted" style="font-size:11px;margin-top:2px;">${milestoneLabel}</div>
          <div class="cream-progress-track"><div class="cream-progress-fill" style="width:${milestonePct}%"></div></div>
          <div style="display:flex;justify-content:space-between;margin-top:8px;font-size:11.5px;font-weight:800;color:#4a1d06;">
            <span>✅ Active: ${stats.qualified_count}</span>
            <span>⏳ Pending: ${stats.pending_count}</span>
            <span style="color:#15803d;">🪙 Earned: ${Number(stats.total_earned).toLocaleString()}</span>
          </div>
        </div>

        ${
          myRef
            ? `<div class="cream-card-row" style="font-size:12px;">
                 <strong>🤝 Invited by ${myRef.inviter_name}</strong>
                 <div class="cream-muted" style="margin-top:2px;">
                   ${
                     myRef.status === 'qualified'
                       ? `✅ Activated! You received +${Number(myRef.reward_coins).toLocaleString()} Welcome Coins.`
                       : `Pass ${Math.max(0, myRef.required_levels - myRef.levels_done)} more level(s) (${myRef.levels_done}/${myRef.required_levels}) to unlock your +${Number(myRef.reward_coins).toLocaleString()} Welcome Coins!`
                   }
                 </div>
               </div>`
            : canApply
              ? `<div class="cream-card-row">
                   <strong style="font-size:12.5px;">🎟️ Have a Friend's Invite Code?</strong>
                   <div id="inv-apply-msg" class="auth-feedback hidden" style="margin-top:6px;"></div>
                   <div style="display:flex;gap:6px;margin-top:6px;">
                     <input class="studio-input" id="inv-code-input" placeholder="CD-XXXXXX" value="${pendingRefCode}" maxlength="14" style="height:36px;text-transform:uppercase;" />
                     <button class="btn-green-3d sm" id="inv-apply-btn" style="width:auto;min-width:80px;">Apply</button>
                   </div>
                 </div>`
              : ''
        }

        <div class="cream-card-row">
          <strong style="font-size:12.5px;">👥 Your Invited Friends</strong>
          <div style="margin-top:4px;max-height:130px;overflow-y:auto;">${friendsHtml}</div>
        </div>
      </div>
    `,
      { extraClass: 'studio-popup' }
    );

    this.card.querySelector('#m-close').onclick = () => this.close();
    this.card.querySelector('#inv-copy-code').onclick = () => onCopy && onCopy(shareUrl, code);
    this.card.querySelector('#inv-share-native').onclick = () => onShare && onShare(shareUrl, code, 'native');
    this.card.querySelector('#inv-share-wa').onclick = () => onShare && onShare(shareUrl, code, 'whatsapp');

    const applyBtn = this.card.querySelector('#inv-apply-btn');
    if (applyBtn && onApplyCode) {
      applyBtn.onclick = async () => {
        const inp = this.card.querySelector('#inv-code-input');
        const msgEl = this.card.querySelector('#inv-apply-msg');
        const val = (inp?.value || '').trim().toUpperCase();
        if (!val) return;
        applyBtn.disabled = true;
        const res = await onApplyCode(val);
        if (res.ok) {
          this.close();
        } else {
          applyBtn.disabled = false;
          if (msgEl) {
            msgEl.textContent = res.error || 'Invalid invite code.';
            msgEl.classList.remove('hidden');
          }
        }
      };
    }
  }

  /**
   * Real-time Account Ban Lockout Notification Modal (auto-unlocks & includes live Check Status retry!)
   */
  openBannedModal({ reason, onCheckStatus, onSignOut }) {
    this.open(
      `
      <div class="studio-ribbon-top" style="background:linear-gradient(180deg,#ef4444,#991b1b);color:#fff;">Account Suspended</div>
      <div class="cream-card-row" style="text-align:center;margin-bottom:12px;">
        <div style="font-size:44px;margin-bottom:6px;">🚫</div>
        <strong style="font-size:17px;color:#991b1b;">Your Account Has Been Banned</strong>
        <p class="cream-muted" id="ban-reason-text" style="margin:8px 0;font-size:13px;line-height:1.45;">
          ${reason || 'Your account has been suspended by an administrator and cannot access gameplay.'}
        </p>
        <div style="font-size:11.5px;color:#64748b;background:rgba(0,0,0,0.06);padding:8px;border-radius:10px;">
          Believe this is a mistake or already unbanned? Tap <strong>Check Status</strong> below or contact <strong>support@colordrop.rakibalom.com</strong>.
        </div>
      </div>
      <div class="btn-row" style="flex-direction:column;">
        <button class="btn-green-3d" id="ban-recheck-btn">Check Account Status</button>
        <button class="btn-orange-3d" id="ban-signout-btn">Sign Out of Account</button>
      </div>
    `,
      { locked: true, extraClass: 'studio-popup' }
    );
    const recheckBtn = this.card.querySelector('#ban-recheck-btn');
    if (recheckBtn) {
      recheckBtn.onclick = async () => {
        if (!onCheckStatus) return;
        recheckBtn.disabled = true;
        recheckBtn.textContent = 'Checking server...';
        const unbanned = await onCheckStatus();
        if (!unbanned && recheckBtn.isConnected) {
          recheckBtn.disabled = false;
          recheckBtn.textContent = 'Still Suspended • Check Again';
        }
      };
    }
    this.card.querySelector('#ban-signout-btn').onclick = () => {
      this.close();
      if (onSignOut) onSignOut();
    };
  }

  /**
   * Google Pay (GPay) Checkout Sheet
   */
  openGPayConfirmModal({ productName, amountUsd, rewardSummary, environment, merchantName }) {
    return new Promise((resolve) => {
      const targetRoot = this.adRoot || this.root;
      const targetCard = this.adCard || this.card;

      targetCard.className = 'modal-card studio-popup';
      targetCard.innerHTML = `
        <div class="studio-ribbon-top">Google Pay Checkout</div>
        <div class="cream-card-row" style="text-align:center;margin-bottom:12px;">
          <div style="display:flex;justify-content:center;margin-bottom:8px;">
            <span style="display:inline-flex;width:64px;height:30px;">${ICONS.gpay}</span>
          </div>
          <strong style="font-size:16px;color:#1e1b4b;">${productName}</strong>
          <div class="cream-muted" style="margin:4px 0 8px;font-size:12.5px;">${rewardSummary}</div>
          <div style="display:flex;justify-content:space-between;padding:8px 10px;border-radius:10px;background:rgba(15,23,42,0.06);font-size:13px;">
            <span>Merchant: <strong>${merchantName}</strong></span>
            <strong style="color:#15803d;font-size:16px;">$${Number(amountUsd).toFixed(2)} USD</strong>
          </div>
          ${
            environment === 'TEST'
              ? '<div style="margin-top:6px;font-size:11px;color:#b45309;font-weight:700;">Google Pay Test Mode Active (No real card charged)</div>'
              : '<div style="margin-top:6px;font-size:11px;color:#15803d;font-weight:700;">Secured by Google Pay Encryption</div>'
          }
        </div>
        <button class="btn-green-3d" id="gpay-confirm-btn">Pay $${Number(amountUsd).toFixed(2)} with Google Pay</button>
        <button class="btn-blue-3d sm" id="gpay-cancel-btn" style="margin-top:8px;">Cancel</button>
      `;
      targetRoot.classList.remove('hidden', 'modal-closing', 'modal-open');
      void targetRoot.offsetWidth;
      targetRoot.classList.add('modal-open');

      const finish = (val) => {
        targetRoot.classList.remove('modal-open');
        targetRoot.classList.add('hidden');
        targetCard.innerHTML = '';
        resolve(val);
      };
      targetCard.querySelector('#gpay-confirm-btn').onclick = () => finish(true);
      targetCard.querySelector('#gpay-cancel-btn').onclick = () => finish(false);
    });
  }

  openPrivacyPolicy(onBack) {
    this.open(
      `
      <div class="studio-ribbon-top">Privacy & Legal</div>
      <button class="studio-close-x" id="m-close">✕</button>
      <div class="cream-card-row" style="font-size:12.5px;line-height:1.55;">
        <p style="margin-top:0;"><strong>ColorDrop: Color Sort Puzzle</strong> stores guest gameplay locally on your device. If you sign in with Google or Email, your progress, rank, and analytics sync securely to <strong>colordrop.rakibalom.com</strong>.</p>
        <p>Ads are delivered by Google AdMob in accordance with UMP consent rules. You can request full account deletion anytime at <strong>colordrop.rakibalom.com/account-deletion.html</strong>.</p>
      </div>
      <button class="btn-green-3d" id="pp-back" style="margin-top:10px;">Back to Settings</button>
    `,
      { extraClass: 'studio-popup' }
    );
    this.card.querySelector('#m-close').onclick = () => this.close();
    this.card.querySelector('#pp-back').onclick = () => onBack();
  }

  openSimulatedAd(type, label) {
    return new Promise((resolve) => {
      let sec = type === 'rewarded' ? 2 : 1;
      const targetRoot = this.adRoot || this.root;
      const targetCard = this.adCard || this.card;

      targetCard.className = 'modal-card studio-popup';
      targetCard.innerHTML = `
        <div class="studio-ribbon-top">${type === 'rewarded' ? 'Rewarded Ad' : 'Quick Break Ad'}</div>
        <div class="cream-card-row" style="text-align:center;margin-bottom:12px;">
          <div style="width:44px;height:44px;margin:0 auto 6px;">${ICONS.adVideo}</div>
          <strong>${label}</strong>
          <p class="cream-muted" style="margin:4px 0 0;font-size:12px;">
            ${
              type === 'rewarded'
                ? 'Rewarded Ad preview (Google AdMob renders natively on Android).'
                : 'Short skippable Interstitial after 7 levels without rewarded ads.'
            }
          </p>
        </div>
        <button class="btn-green-3d" id="sim-ad-finish" disabled>Please wait (${sec}s)...</button>
        ${type === 'rewarded' ? '<button class="btn-blue-3d sm" id="sim-ad-cancel" style="margin-top:8px;">Skip (No Reward)</button>' : ''}
      `;
      targetRoot.classList.remove('hidden', 'modal-closing', 'modal-open');
      void targetRoot.offsetWidth;
      targetRoot.classList.add('modal-open');

      const finishBtn = targetCard.querySelector('#sim-ad-finish');
      const cancelBtn = targetCard.querySelector('#sim-ad-cancel');

      const timer = setInterval(() => {
        sec--;
        if (sec <= 0) {
          clearInterval(timer);
          finishBtn.disabled = false;
          finishBtn.textContent = type === 'rewarded' ? 'Claim Reward' : 'Continue Game';
        } else {
          finishBtn.textContent = `Please wait (${sec}s)...`;
        }
      }, 1000);

      const closeOverlay = (result) => {
        clearInterval(timer);
        targetRoot.classList.remove('modal-open');
        targetRoot.classList.add('hidden');
        targetCard.innerHTML = '';
        resolve(result);
      };

      finishBtn.onclick = () => closeOverlay(true);
      if (cancelBtn) cancelBtn.onclick = () => closeOverlay(false);
    });
  }
}
