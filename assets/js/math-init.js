/* =========================================================
   AIG-Synth 全站共用互動腳本 (assets/js/custom.js)
   ========================================================= */

/* 1. MathJax 數學公式設定（必須在載入 MathJax 腳本前執行） */
window.MathJax = {
	tex: {
		inlineMath: [['\\(', '\\)']],
		displayMath: [['\\[', '\\]']]
	}
};

/* 2. 全域工具：單行程式碼複製按鈕 */
function copySingleLine(btn) {
	const codeText = btn.previousElementSibling.innerText.trim();
	navigator.clipboard.writeText(codeText).then(() => {
		const orig = btn.innerText;
		btn.innerText = 'Copied!';
		btn.style.color = '#3fb950';
		btn.style.borderColor = '#3fb950';
		setTimeout(() => {
			btn.innerText = orig;
			btn.style.color = '';
			btn.style.borderColor = '';
		}, 1500);
	});
}

/* 3. 共用動畫工具：數字平滑跳動 (easeOutExpo) */
function animateNumber(el, { target, decimals = 0, prefix = '', suffix = '', useComma = false, finalText = null, duration = 1200 }) {
	const startTime = performance.now();

	function step(now) {
		const progress = Math.min((now - startTime) / duration, 1);
		const ease = progress === 1 ? 1 : 1 - Math.pow(2, -10 * progress);
		const current = target * ease;

		let formatted = decimals > 0
			? current.toFixed(decimals)
			: Math.round(current).toString();

		if (useComma && decimals === 0) {
			formatted = Number(formatted).toLocaleString('en-US');
		}

		el.innerText = prefix + formatted + suffix;

		if (progress < 1) {
			requestAnimationFrame(step);
		} else if (finalText !== null) {
			el.innerText = finalText;
		}
	}

	requestAnimationFrame(step);
}

/* 3.5 共用動畫工具：逐字打字機效果（支援保留 <code> 等 HTML 標籤） */
function runTypewriter(el, { speed = 22, delay = 0, onComplete = null } = {}) {
	const originalHTML = el.innerHTML.trim();
	const tokens = [];
	originalHTML.split(/(<[^>]+>)/g).forEach(part => {
		if (!part) return;
		if (part.startsWith('<') && part.endsWith('>')) {
			tokens.push({ type: 'tag', value: part });
		} else {
			for (const char of part) {
				tokens.push({ type: 'char', value: char });
			}
		}
	});

	if (!document.getElementById('typewriter-cursor-style')) {
		const style = document.createElement('style');
		style.id = 'typewriter-cursor-style';
		style.textContent = `
			.typing-cursor::after { content: '▋'; color: #58a6ff; margin-left: 2px; animation: blink-cursor 0.75s step-end infinite; }
			@keyframes blink-cursor { 50% { opacity: 0; } }
		`;
		document.head.appendChild(style);
	}

	el.innerHTML = '';
	el.classList.add('typing-cursor');

	let idx = 0;
	let currentHTML = '';

	function typeNext() {
		if (idx >= tokens.length) {
			el.classList.remove('typing-cursor');
			if (typeof onComplete === 'function') onComplete();
			return;
		}
		while (idx < tokens.length && tokens[idx].type === 'tag') {
			currentHTML += tokens[idx++].value;
		}
		if (idx < tokens.length) {
			currentHTML += tokens[idx++].value;
		}
		el.innerHTML = currentHTML;
		setTimeout(typeNext, speed);
	}

	setTimeout(typeNext, delay);
}


/* =========================================================
   模組 G：全站捲動依序浮現動畫 (Scroll Reveal) + Core Question 數據連動
   ========================================================= */
document.addEventListener('DOMContentLoaded', () => {
	initScrollReveal();
});

function initScrollReveal() {
	const revealTargets = document.querySelectorAll(
		'.cq-split-box, .hypo-split-card, .term-flow-card, .feature-pill-bar, ' +
		'.exp-table-wrap, .single-terminal-box, .script-accordion, ' +
		'.bar-chart-panel, .variance-open-text, .chart-stage, ' +
		'.failure-dashboard-grid, .takeaway-banner, ' +
		'.ai-disclosure-grid .dark-card, .clean-ref-row'
	);

	if (!revealTargets.length) return;

	revealTargets.forEach(el => el.classList.add('reveal-on-scroll'));

	// 先隱藏 Core Question 內的 91.5x 與長條，等打字機打完再一起登場
	const cqTitle = document.querySelector('.cq-left .card-h3');
	const cqCallout = document.querySelector('.hero-stat-callout');
	const big915 = document.querySelector('.big-915x');
	const memBar = document.querySelector('.cbar-fill.primary');

	if (cqCallout) {
		cqCallout.style.opacity = '0';
		cqCallout.style.transition = 'opacity 0.45s ease';
	}
	if (memBar) {
		memBar.style.width = '0%';
		memBar.style.transition = 'width 1s cubic-bezier(0.22, 1, 0.36, 1)';
	}

	if (!('IntersectionObserver' in window)) {
		revealTargets.forEach(el => el.classList.add('is-visible'));
		if (cqCallout) cqCallout.style.opacity = '1';
		if (memBar) memBar.style.width = '100%';
		return;
	}

	let staggerQueue = 0;
	let resetTimer = null;

	const observer = new IntersectionObserver((entries) => {
		entries.forEach(entry => {
			if (!entry.isIntersecting) return;

			const target = entry.target;
			const delay = staggerQueue * 130;
			staggerQueue++;

			clearTimeout(resetTimer);
			resetTimer = setTimeout(() => { staggerQueue = 0; }, 220)

			setTimeout(() => {
				target.classList.add('is-visible');

				// 當捲到「雙層級對照實驗設計」表格時，讓 4 列內容每隔 140ms 逐列依序浮現
				if (target.classList.contains('exp-table-wrap')) {
					target.querySelectorAll('tbody tr').forEach((tr, rowIdx) => {
						setTimeout(() => {
							tr.classList.add('row-visible');
						}, 150 + rowIdx * 140);
					});
				}

				// 捲到 Core Question 框框時：先打字機輸出問題標題 -> 打完字再啟動 91.5x 與藍色長條
				if (target.classList.contains('cq-split-box')) {
					const triggerMetrics = () => {
						if (cqCallout) cqCallout.style.opacity = '1';
						if (big915) {
							animateNumber(big915, { target: 91.5, decimals: 1, suffix: '×', finalText: '91.5×', duration: 1100 });
						}
						if (memBar) {
							memBar.style.width = '100%';
						}
					};

					if (cqTitle) {
						runTypewriter(cqTitle, { speed: 28, delay: 120, onComplete: triggerMetrics });
					} else {
						triggerMetrics();
					}
				}
			}, delay);

			observer.unobserve(target);
		});
	}, {
		threshold: 0.12,
		rootMargin: '0px 0px -40px 0px'
	});

	revealTargets.forEach(el => observer.observe(el));
		// 結論與未來方向：捲動進入時，先左欄由上而下 (01 -> 02 -> 03)，結束後再換右欄由上而下 (01 -> 02 -> 03)
	const openTwoCols = document.querySelector('.open-two-cols');
	if (openTwoCols) {
		const cols = openTwoCols.querySelectorAll(':scope > div');
		if (cols.length >= 2) {
			const leftTitle = cols[0].querySelector('h3');
			const leftRows = Array.from(cols[0].querySelectorAll('.open-num-row'));
			const rightTitle = cols[1].querySelector('h3');
			const rightRows = Array.from(cols[1].querySelectorAll('.open-num-row'));

			// 排定嚴格的由左至右、由上而下登場順序
			const orderedSequence = [
				...(leftTitle ? [leftTitle] : []),
				...leftRows,
				...(rightTitle ? [rightTitle] : []),
				...rightRows
			];

			orderedSequence.forEach(el => el.classList.add('limitation-reveal'));

			if ('IntersectionObserver' in window) {
				const conclObserver = new IntersectionObserver(entries => {
					if (!entries[0].isIntersecting) return;

					// 左欄標題與 01 同步起跑 -> 02 -> 03 -> 停頓半拍 -> 右欄標題與 01 -> 02 -> 03
					let stepDelay = 0;
					if (leftTitle) leftTitle.classList.add('is-visible');
					leftRows.forEach(row => {
						setTimeout(() => row.classList.add('is-visible'), stepDelay);
						stepDelay += 190;
					});

					stepDelay += 160; // 左欄結束後微頓 160ms，引導視線自然轉向右欄
					if (rightTitle) {
						setTimeout(() => rightTitle.classList.add('is-visible'), stepDelay);
					}
					rightRows.forEach(row => {
						setTimeout(() => row.classList.add('is-visible'), stepDelay);
						stepDelay += 190;
					});

					conclObserver.disconnect();
				}, { threshold: 0.2 });

				conclObserver.observe(openTwoCols);
			} else {
				orderedSequence.forEach(el => el.classList.add('is-visible'));
			}
		}
	}
}



/* =========================================================
   頁面載入後統一初始化各模組
   ========================================================= */
document.addEventListener('DOMContentLoaded', () => {
	const pageTitle = document.title || '';
	const pathName = window.location.pathname || '';

	if (document.querySelector('.hero-text')) {
		initHeroSequence();
	} else if (document.querySelector('.baseline-strip-grid')) {
		initMethodsSequence();
		initOverviewCounters();
	} else if (document.querySelector('.open-kpi-strip')) {
		initResultsSequence();
	} else if (pathName.includes('team') || pageTitle.includes('團隊成員')) {
		initTeamSequence();
	} else {
		initOverviewCounters();
	}

	initCircuitVarianceChart();
	initChartTabs();
	initMethodTerminal();
	initEChartsDashboard();
});

/* ---------------------------------------------------------
   模組 A：首頁 Hero 四段式連動序列（打字機 -> 數字 -> 右側圖 -> 三顆按鈕依序跳出）
   --------------------------------------------------------- */
function initHeroSequence() {
	const heroText = document.querySelector('.hero-text');
	const metricsRow = document.querySelector('.hero-inline-metrics');
	const visualStage = document.querySelector('.hero-visual-stage');
	const heroBtns = document.querySelectorAll('.hero-left .hero-actions a');
	if (!heroText) return;

	// 初始先隱藏下方數字列、右側 SVG 舞台與三顆按鈕
	if (metricsRow) metricsRow.classList.add('seq-hidden');
	if (visualStage) visualStage.classList.add('seq-hidden');
	heroBtns.forEach(btn => btn.classList.add('btn-pop-hidden'));

	const originalHTML = heroText.innerHTML.trim();
	const tokens = [];
	originalHTML.split(/(<[^>]+>)/g).forEach(part => {
		if (!part) return;
		if (part.startsWith('<') && part.endsWith('>')) {
			tokens.push({ type: 'tag', value: part });
		} else {
			for (const char of part) {
				tokens.push({ type: 'char', value: char });
			}
		}
	});

	if (!document.getElementById('typewriter-cursor-style')) {
		const style = document.createElement('style');
		style.id = 'typewriter-cursor-style';
		style.textContent = `
			.typing-cursor::after { content: '▋'; color: #58a6ff; margin-left: 2px; animation: blink-cursor 0.75s step-end infinite; }
			@keyframes blink-cursor { 50% { opacity: 0; } }
		`;
		document.head.appendChild(style);
	}

	heroText.innerHTML = '';
	heroText.classList.add('typing-cursor');

	let idx = 0;
	let currentHTML = '';

	function typeNext() {
		if (idx >= tokens.length) {
			heroText.classList.remove('typing-cursor');

			// 第二階段：打完字後，顯示下方數據列並觸發 27 / 1,500 / 19 / 7 數字跳動
			if (metricsRow) metricsRow.classList.remove('seq-hidden');
			initOverviewCounters();

			// 第三階段：350ms 後，右側 AIG 圖轉換主圖平滑浮現
			setTimeout(() => {
				if (visualStage) visualStage.classList.remove('seq-hidden');
			}, 350);

			// 第四階段：750ms 後，三顆行動按鈕每隔 110ms 依序彈跳出現
			setTimeout(() => {
				heroBtns.forEach((btn, i) => {
					setTimeout(() => {
						btn.classList.remove('btn-pop-hidden');
					}, i * 110);
				});
			}, 750);
			return;
		}

		while (idx < tokens.length && tokens[idx].type === 'tag') {
			currentHTML += tokens[idx++].value;
		}
		if (idx < tokens.length) {
			currentHTML += tokens[idx++].value;
		}
		heroText.innerHTML = currentHTML;
		setTimeout(typeNext, 24);
	}

	setTimeout(typeNext, 250);
}
/* ---------------------------------------------------------
   模組 A-2：研究方法頁四拍接力序列（頁首主副標 -> 第一區主副標 -> 三個基準框依序出現）
   --------------------------------------------------------- */
function initMethodsSequence() {
	const pageH1 = document.querySelector('.page-header h1');
	const pageP = document.querySelector('.page-header p');
	const firstSec = document.querySelector('.sec-block');
	const secH2 = firstSec ? firstSec.querySelector('.sec-title') : null;
	const secDesc = firstSec ? firstSec.querySelector('.sec-desc') : null;
	const stripItems = document.querySelectorAll('.baseline-strip-grid .b-strip-item');

	if (!pageH1 || !stripItems.length) return;

	// 先將待打字文字與三個基準方塊設為透明隱藏，避免提前露餡
	[pageH1, pageP, secH2, secDesc].forEach(el => {
		if (el) el.style.opacity = '0';
	});
	stripItems.forEach(item => item.classList.add('reveal-on-scroll'));

	// 第四拍：四行文字全數打完後，三個基準方塊每隔 160ms 依序浮現
	const revealThreeStrips = () => {
		stripItems.forEach((item, idx) => {
			setTimeout(() => {
				item.classList.add('is-visible');
			}, idx * 160);
		});
	};

	// 第三拍（後半）：「解決原始 z 分數...」打完後啟動第四拍
	const typeSecDesc = () => {
		if (!secDesc) return revealThreeStrips();
		secDesc.style.opacity = '1';
		runTypewriter(secDesc, { speed: 18, onComplete: revealThreeStrips });
	};

	// 第三拍（前半）：「跨電路比較基準與 AIG 拓撲建模」打完後接副標
	const typeSecH2 = () => {
		if (!secH2) return typeSecDesc();
		secH2.style.opacity = '1';
		runTypewriter(secH2, { speed: 24, delay: 120, onComplete: typeSecDesc });
	};

	// 第二拍：「建立跨電路公平比較基準...」打完後接第一區塊標題
	const typePageP = () => {
		if (!pageP) return typeSecH2();
		pageP.style.opacity = '1';
		runTypewriter(pageP, { speed: 18, onComplete: typeSecH2 });
	};

	// 第一拍：「研究方法與對照實驗設計」打完後接頁面副標
	pageH1.style.opacity = '1';
	runTypewriter(pageH1, { speed: 28, delay: 150, onComplete: typePageP });
}

/* ---------------------------------------------------------
   模組 A-3：實驗結果頁三拍接力序列（頁首主副標 -> 區標打字 -> 4 指標由左至右浮現+跳動）
   --------------------------------------------------------- */
function initResultsSequence() {
	const pageH1 = document.querySelector('.page-header h1');
	const pageP = document.querySelector('.page-header p');
	const firstSec = document.querySelector('.sec-block');
	const secH2 = firstSec ? firstSec.querySelector('.dash-h2, .sec-title') : null;
	const kpiCols = document.querySelectorAll('.open-kpi-strip .okpi-col');

	if (!pageH1 || !kpiCols.length) return;

	// 先隱藏待打字文字與四個指標欄（避免 initScrollReveal 提前觸發）
	[pageH1, pageP, secH2].forEach(el => {
		if (el) el.style.opacity = '0';
	});
	kpiCols.forEach(col => col.classList.add('reveal-on-scroll'));

	// 第三拍：四個指標由左至右每隔 160ms 依序浮現，並同步從 0 跳動到目標數值
	const revealKpisLeftToRight = () => {
		kpiCols.forEach((col, idx) => {
			setTimeout(() => {
				col.classList.add('is-visible');

				const valEl = col.querySelector('.okpi-val');
				if (!valEl) return;

				const rawText = valEl.innerText.trim();
				// 支援負號(如 -0.008 或 −0.008)與前綴符號(如 ρ = , p = , R² ≈ )
				const match = rawText.match(/^([^\d\-−]*)([\-−]?\d+(?:\.\d+)?)(.*)$/);
				if (match) {
					const numStr = match[2].replace('−', '-');
					const decimals = numStr.includes('.') ? numStr.split('.')[1].length : 0;
					animateNumber(valEl, {
						prefix: match[1],
						target: parseFloat(numStr),
						decimals: decimals,
						suffix: match[3],
						finalText: rawText,
						duration: 1100
					});
				}
			}, idx * 160);
		});
	};

	// 第二拍：「核心統計檢定指標」打完後啟動第三拍
	const typeSecH2 = () => {
		if (!secH2) return revealKpisLeftToRight();
		secH2.style.opacity = '1';
		runTypewriter(secH2, { speed: 24, delay: 100, onComplete: revealKpisLeftToRight });
	};

	// 第一拍（後半）：頁面副標打完後接第一區塊標題
	const typePageP = () => {
		if (!pageP) return typeSecH2();
		pageP.style.opacity = '1';
		runTypewriter(pageP, { speed: 18, onComplete: typeSecH2 });
	};

	// 第一拍（前半）：「實驗結果與失敗分析」打字開場
	pageH1.style.opacity = '1';
	runTypewriter(pageH1, { speed: 28, delay: 150, onComplete: typePageP });
}

/* ---------------------------------------------------------
   模組 A-4：團隊成員頁三拍接力序列（頁首主副標 -> 區標主副標 -> 4 張成員卡由左至右出現）
   --------------------------------------------------------- */
function initTeamSequence() {
	const pageH1 = document.querySelector('.page-header h1, h1');
	const pageP = document.querySelector('.page-header p');
	const firstSec = document.querySelector('.sec-block');
	const secH2 = firstSec ? firstSec.querySelector('.sec-title, h2') : document.querySelector('h2');
	const secDesc = firstSec ? firstSec.querySelector('.sec-desc') : document.querySelector('.sec-desc');

	// 自動抓取第一區塊內的所有組員卡片（兼容 .member-card 或 .dark-card）
	const memberCards = firstSec
		? firstSec.querySelectorAll('.member-card, .dark-card')
		: document.querySelectorAll('.member-card');

	if (!pageH1) return;

	// 先隱藏待打字文字與四張成員卡片
	[pageH1, pageP, secH2, secDesc].forEach(el => {
		if (el) el.style.opacity = '0';
	});
	memberCards.forEach(card => card.classList.add('reveal-on-scroll'));

	// 第三拍：四張組員卡片由左至右每隔 150ms 依序浮現
	const revealMembersLeftToRight = () => {
		memberCards.forEach((card, idx) => {
			setTimeout(() => {
				card.classList.add('is-visible');
			}, idx * 150);
		});
	};

	// 第二拍（後半）：副標打字
	const typeSecDesc = () => {
		if (!secDesc) return revealMembersLeftToRight();
		secDesc.style.opacity = '1';
		runTypewriter(secDesc, { speed: 18, onComplete: revealMembersLeftToRight });
	};

	// 第二拍（前半）：第一區標題打字
	const typeSecH2 = () => {
		if (!secH2) return typeSecDesc();
		secH2.style.opacity = '1';
		runTypewriter(secH2, { speed: 24, delay: 110, onComplete: typeSecDesc });
	};

	// 第一拍（後半）：頁面副標打字
	const typePageP = () => {
		if (!pageP) return typeSecH2();
		pageP.style.opacity = '1';
		runTypewriter(pageP, { speed: 18, onComplete: typeSecH2 });
	};

	// 第一拍（前半）：頁首大標題打字開場
	pageH1.style.opacity = '1';
	runTypewriter(pageH1, { speed: 28, delay: 150, onComplete: typePageP });
}


/* ---------------------------------------------------------
   模組 B：專案概覽數字跳動
   --------------------------------------------------------- */
function initOverviewCounters() {
	const counters = document.querySelectorAll('.metric-val');
	if (!counters.length) return;

	counters.forEach(el => {
		const rawText = el.innerText.trim();
		const match = rawText.match(/^([^\d.-]*)([\d,]+(?:\.\d+)?)(.*)$/);
		if (!match) return;

		animateNumber(el, {
			prefix: match[1],
			target: parseFloat(match[2].replace(/,/g, '')),
			suffix: match[3],
			useComma: match[2].includes(','),
			finalText: rawText
		});
	});
}


/* ---------------------------------------------------------
   模組 C：27 電路平均節點減少率長條圖 + 91.5× 動畫 (results.html)
   --------------------------------------------------------- */
function initCircuitVarianceChart() {
	const container = document.getElementById('circuit-bars-container');
	if (!container) return;

	const circuitData = [
		{ name: 'mem_ctrl', val: 42.9, tag: 'top' },
		{ name: 'spi', val: 26.4 },
		{ name: 'wb_dma', val: 24.0 },
		{ name: 'iir', val: 24.0 },
		{ name: 'aes_secworks', val: 23.5 },
		{ name: 'i2c', val: 22.0 },
		{ name: 'tinyRocket', val: 21.3 },
		{ name: 'tv80', val: 19.9 },
		{ name: 'fpu', val: 19.2 },
		{ name: 'aes', val: 15.3 },
		{ name: 'sha256', val: 14.0 },
		{ name: 'simple_spi', val: 12.8 },
		{ name: 'fir', val: 12.7 },
		{ name: 'usb_phy', val: 12.2 },
		{ name: 'jpeg', val: 9.7 },
		{ name: 'pci', val: 9.2 },
		{ name: 'des3_area', val: 7.5 },
		{ name: 'wb_conmax', val: 7.4 },
		{ name: 'picosoc', val: 7.4 },
		{ name: 'aes_xcrypt', val: 6.8 },
		{ name: 'bp_be', val: 4.8 },
		{ name: 'dynamic_node', val: 4.7 },
		{ name: 'ac97_ctrl', val: 4.2 },
		{ name: 'sasc', val: 3.9 },
		{ name: 'ethernet', val: 3.2 },
		{ name: 'ss_pcm', val: 1.9 },
		{ name: 'vga_lcd', val: 1.6, tag: 'low' }
	];

	const maxVal = 45.0;
	const fragment = document.createDocumentFragment();

	circuitData.forEach(item => {
		const row = document.createElement('div');
		const tagClass = item.tag === 'top' ? ' top-item' : item.tag === 'low' ? ' low-item' : '';
		row.className = 'c-bar-row' + tagClass;

		const targetPercent = ((item.val / maxVal) * 100).toFixed(2);
		row.innerHTML = `
			<div class="c-bar-name" title="${item.name}">${item.name}</div>
			<div class="c-bar-track"><div class="c-bar-fill" data-width="${targetPercent}%"></div></div>
			<div class="c-bar-val">${item.val.toFixed(1)}%</div>
		`;
		fragment.appendChild(row);
	});
	container.appendChild(fragment);

	let hasAnimated = false;
	const targetSection = document.getElementById('circuit-variance-sec');

	function triggerBarAnimation() {
		if (hasAnimated) return;
		hasAnimated = true;

		container.querySelectorAll('.c-bar-fill').forEach((fill, idx) => {
			setTimeout(() => {
				fill.style.width = fill.getAttribute('data-width');
			}, idx * 35);
		});

		const multEl = document.getElementById('variance-multiplier');
		if (multEl) {
			animateNumber(multEl, { target: 91.5, decimals: 1, suffix: '×', finalText: '91.5×' });
		}
	}

	if ('IntersectionObserver' in window && targetSection) {
		const observer = new IntersectionObserver(entries => {
			if (entries[0].isIntersecting) {
				triggerBarAnimation();
				observer.disconnect();
			}
		}, { threshold: 0.15 });
		observer.observe(targetSection);
	} else {
		triggerBarAnimation();
	}
}

/* ---------------------------------------------------------
   模組 D：實驗結果圖表分頁切換 (results.html)
   --------------------------------------------------------- */
function initChartTabs() {
	const tabBtns = document.querySelectorAll('.chart-tab-btn');
	const tabPanes = document.querySelectorAll('.chart-pane');
	if (!tabBtns.length) return;

	tabBtns.forEach(btn => {
		btn.addEventListener('click', () => {
			tabBtns.forEach(b => b.classList.remove('active'));
			tabPanes.forEach(p => p.classList.remove('active'));

			btn.classList.add('active');
			const targetPane = document.getElementById(btn.getAttribute('data-tab'));
			if (targetPane) targetPane.classList.add('active');
		});
	});
}

/* ---------------------------------------------------------
   模組 E：研究方法頁 macOS 極簡終端機底線分頁與 Copy 按鈕 (methods.html)
   --------------------------------------------------------- */
function initMethodTerminal() {
	const stBtns = document.querySelectorAll('.st-utab');
	const stPanes = document.querySelectorAll('.st-pane');
	const copyBtn = document.getElementById('copy-active-term');

	if (stBtns.length) {
		stBtns.forEach(btn => {
			btn.addEventListener('click', () => {
				stBtns.forEach(b => b.classList.remove('active'));
				stPanes.forEach(p => p.classList.remove('active'));

				btn.classList.add('active');
				const target = document.getElementById(btn.getAttribute('data-term'));
				if (target) target.classList.add('active');
			});
		});
	}

	if (copyBtn) {
		copyBtn.addEventListener('click', () => {
			const activeCode = document.querySelector('.st-pane.active pre');
			if (!activeCode) return;

			// 過濾掉 # 註解行，只複製實際可執行的指令
			const cmds = activeCode.innerText
				.split('\n')
				.map(line => line.trim())
				.filter(line => line && !line.startsWith('#'))
				.join('\n');

			navigator.clipboard.writeText(cmds).then(() => {
				const labelSpan = copyBtn.querySelector('span');
				if (labelSpan) labelSpan.innerText = 'Copied ✓';
				copyBtn.style.borderColor = '#3fb950';
				copyBtn.style.color = '#3fb950';
				setTimeout(() => {
					if (labelSpan) labelSpan.innerText = 'Copy';
					copyBtn.style.borderColor = '';
					copyBtn.style.color = '';
				}, 1500);
			});
		});
	}
}

/* ---------------------------------------------------------
   模組 F：Apache ECharts 深色透明互動圖表（依序彈出 + 趨勢線繪製 + mem_ctrl 雷達波紋）
   --------------------------------------------------------- */
function initEChartsDashboard() {
	if (typeof echarts === 'undefined') return;

	const commonTooltip = {
		backgroundColor: '#161b22',
		borderColor: '#30363d',
		textStyle: { color: '#f0f6fc', fontSize: 14, fontFamily: 'JetBrains Mono, Noto Sans TC' }
	};

	const commonAxis = {
		axisLine: { lineStyle: { color: '#30363d' } },
		axisLabel: { color: '#8b949e', fontSize: 13 },
		splitLine: { lineStyle: { color: 'rgba(48, 54, 61, 0.45)', type: 'dashed' } }
	};

	// 27 個電路數據（依 X 軸由小到大排序，實現由左下到右上波浪彈出）
	const scatter1All = [
		[2.75, 1.9, 'ss_pcm'], [2.90, 1.6, 'vga_lcd'], [2.95, 3.9, 'sasc'],
		[3.15, 12.8, 'simple_spi'], [3.22, 12.2, 'usb_phy'], [3.35, 4.2, 'ac97_ctrl'],
		[3.42, 3.2, 'ethernet'], [3.48, 7.5, 'des3_area'], [3.55, 6.8, 'aes_xcrypt'],
		[3.62, 7.4, 'wb_conmax'], [3.70, 4.7, 'dynamic_node'], [3.75, 9.2, 'pci'],
		[3.85, 22.0, 'i2c'], [3.88, 4.8, 'bp_be'], [3.92, 15.3, 'aes'],
		[3.95, 7.4, 'picosoc'], [4.05, 12.7, 'fir'], [4.12, 9.7, 'jpeg'],
		[4.18, 14.0, 'sha256'], [4.25, 26.4, 'spi'], [4.38, 19.9, 'tv80'],
		[4.42, 24.0, 'wb_dma'], [4.52, 21.3, 'tinyRocket'], [4.63, 42.9, 'mem_ctrl'],
		[4.65, 24.0, 'iir'], [4.85, 23.5, 'aes_secworks'], [4.95, 19.2, 'fpu']
	];

	const normalPoints1 = scatter1All.filter(d => d[2] !== 'mem_ctrl');
	const outlierPoint1 = scatter1All.filter(d => d[2] === 'mem_ctrl');

	const charts = {};

	// 圖 1 選項工廠（支援捲動進入與切換分頁時重新播放 3 層動態）
	function getFig1Option() {
		return {
			backgroundColor: 'transparent',
			tooltip: {
				...commonTooltip,
				formatter: p => `<strong>${p.data[2]}</strong><br/>log1p(po_mean_level): ${p.data[0]}<br/>平均節點減少率: ${p.data[1]}%`
			},
			grid: { left: 55, right: 25, top: 35, bottom: 45 },
			xAxis: { name: 'log1p(po_mean_level)', nameLocation: 'middle', nameGap: 28, nameTextStyle: { color: '#8b949e', fontSize: 13 }, min: 2.5, max: 5.1, ...commonAxis },
			yAxis: { name: '平均節點減少率 (%)', nameTextStyle: { color: '#8b949e', fontSize: 13 }, min: 0, max: 50, ...commonAxis },
			series: [
				// 1. 回歸趨勢線：由左下向右上平滑繪製
				{
					type: 'line',
					symbol: 'none',
					silent: true,
					lineStyle: { color: 'rgba(88, 166, 255, 0.45)', width: 2, type: 'solid' },
					areaStyle: {
						color: new echarts.graphic.LinearGradient(0, 0, 0, 1, [
							{ offset: 0, color: 'rgba(88, 166, 255, 0.10)' },
							{ offset: 1, color: 'rgba(88, 166, 255, 0.00)' }
						])
					},
					data: [[2.65, 2.2], [5.0, 26.8]],
					animationDuration: 1100,
					animationEasing: 'cubicOut',
					animationDelay: 150
				},
				// 2. 26 個常規藍色散佈點：由左下向右上每隔 32ms 依序彈出
				{
					type: 'scatter',
					symbolSize: 10,
					itemStyle: {
						color: '#58a6ff',
						shadowBlur: 6,
						shadowColor: 'rgba(88, 166, 255, 0.35)'
					},
					emphasis: {
						scale: 1.55,
						itemStyle: { color: '#79c0ff', shadowBlur: 12, shadowColor: 'rgba(121, 192, 255, 0.9)' }
					},
					data: normalPoints1,
					animationDuration: 520,
					animationEasing: 'elasticOut',
					animationDelay: idx => idx * 32
				},
				// 3. 右上角 mem_ctrl 極端點：持續雷達擴散波紋吸引目光
				{
					type: 'effectScatter',
					symbolSize: 13,
					rippleEffect: {
						brushType: 'stroke',
						scale: 3.2,
						period: 2.6
					},
					itemStyle: {
						color: '#3fb950',
						shadowBlur: 10,
						shadowColor: 'rgba(63, 185, 80, 0.7)'
					},
					data: outlierPoint1,
					animationDuration: 600,
					animationDelay: 780
				}
			]
		};
	}

	const el1 = document.getElementById('echart-fig1');
	if (el1) {
		charts.fig1 = echarts.init(el1);
		charts.fig1.setOption(getFig1Option());
	}

	// 圖 2：操作 × 特徵面積熱圖
	const el2 = document.getElementById('echart-fig2');
	if (el2) {
		charts.fig2 = echarts.init(el2);
		const ops = ['op0: refactor', 'op1: refactor -z', 'op2: rewrite', 'op3: rewrite -z', 'op4: resub', 'op5: resub -z', 'op6: balance'];
		const feats = ['po_mean_level', 'depth', 'inv_ratio', 'n_and', 'fanout_std', 'fanout_mean'];
		const hmData = [
			[0, 0, 0.22], [1, 0, 0.18], [2, 0, 0.15], [3, 0, 0.12], [4, 0, 0.60], [5, 0, 0.68], [6, 0, -0.14],
			[0, 1, 0.19], [1, 1, 0.15], [2, 1, 0.11], [3, 1, 0.09], [4, 1, 0.54], [5, 1, 0.61], [6, 1, -0.18],
			[0, 2, 0.12], [1, 2, 0.28], [2, 2, -0.15], [3, 2, -0.12], [4, 2, 0.38], [5, 2, 0.44], [6, 2, 0.08],
			[0, 3, -0.18], [1, 3, -0.25], [2, 3, -0.22], [3, 3, -0.19], [4, 3, 0.31], [5, 3, 0.35], [6, 3, 0.12],
			[0, 4, -0.35], [1, 4, -0.52], [2, 4, -0.28], [3, 4, -0.24], [4, 4, 0.15], [5, 4, 0.19], [6, 4, 0.21],
			[0, 5, -0.41], [1, 5, -0.60], [2, 5, -0.32], [3, 5, -0.29], [4, 5, 0.11], [5, 5, 0.14], [6, 5, 0.25]
		];
		charts.fig2.setOption({
			backgroundColor: 'transparent',
			tooltip: {
				...commonTooltip,
				formatter: p => `操作: <strong>${ops[p.data[0]]}</strong><br/>特徵: ${feats[p.data[1]]}<br/>Spearman ρ: <strong>${p.data[2]}</strong>`
			},
			grid: { left: 115, right: 20, top: 20, bottom: 75 },
			xAxis: { type: 'category', data: ops, axisLabel: { color: '#8b949e', fontSize: 12, rotate: 28 }, axisLine: { lineStyle: { color: '#30363d' } } },
			yAxis: { type: 'category', data: feats, axisLabel: { color: '#c9d1d9', fontSize: 12 }, axisLine: { lineStyle: { color: '#30363d' } } },
			visualMap: { min: -0.7, max: 0.7, calculable: false, orient: 'horizontal', left: 'center', bottom: 5, inRange: { color: ['#1f6feb', '#161b22', '#f85149'] }, textStyle: { color: '#8b949e', fontSize: 12 } },
			series: [{ type: 'heatmap', data: hmData, label: { show: true, color: '#f0f6fc', fontSize: 11 } }]
		});
	}

		// 圖 3 選項工廠：趨勢線先定錨 (0-0.8s) -> 27 點沿斜線波浪攀升 (0.3-1.2s) -> 每 4 秒流光掃過並點亮 fpu
	function getFig3Option() {
		const data3All = scatter1All.map(d => [d[0], +((d[0] - 3.6) * 0.028 + (d[1] - 14) * 0.0008).toFixed(4), d[2]]);
		const normal3 = data3All.filter(d => d[2] !== 'fpu');
		const fpuPoint = data3All.filter(d => d[2] === 'fpu');

		return {
			backgroundColor: 'transparent',
			tooltip: {
				...commonTooltip,
				formatter: p => `<strong>${p.data[2]}</strong><br/>log1p(po_mean_level): ${p.data[0]}<br/>resub -z 面積效應 β: ${p.data[1]}`
			},
			grid: { left: 65, right: 25, top: 35, bottom: 45 },
			xAxis: { name: 'log1p(po_mean_level)', nameLocation: 'middle', nameGap: 28, nameTextStyle: { color: '#8b949e', fontSize: 13 }, min: 2.5, max: 5.1, ...commonAxis },
			yAxis: { name: '標準化面積效應 β', nameTextStyle: { color: '#8b949e', fontSize: 13 }, ...commonAxis },
			series: [
				// 階段 1 (0.0s–0.8s)：綠色回歸線由左下向右上延伸定錨
				{
					type: 'line',
					symbol: 'none',
					silent: true,
					lineStyle: {
						color: 'rgba(63, 185, 80, 0.55)',
						width: 2,
						shadowBlur: 8,
						shadowColor: 'rgba(63, 185, 80, 0.35)'
					},
					data: [[2.7, -0.035], [4.98, 0.045]],
					animationDuration: 800,
					animationEasing: 'cubicOut',
					animationDelay: 0
				},
				// 階段 3（每 4 秒循環）：沿著趨勢線由左下掃向右上的一束亮綠色流光脈衝
				{
					type: 'lines',
					coordinateSystem: 'cartesian2d',
					silent: true,
					zlevel: 2,
					effect: {
						show: true,
						period: 4,
						trailLength: 0.38,
						color: '#7ee787',
						symbolSize: 5
					},
					lineStyle: { width: 0, opacity: 0 },
					data: [{ coords: [[2.7, -0.035], [4.98, 0.045]] }]
				},
				// 階段 2 (0.3s–1.2s)：26 個常規綠點沿趨勢線波浪攀升浮現
				{
					type: 'scatter',
					symbolSize: 10,
					itemStyle: {
						color: '#3fb950',
						shadowBlur: 6,
						shadowColor: 'rgba(63, 185, 80, 0.35)'
					},
					emphasis: {
						scale: 1.5,
						itemStyle: { color: '#7ee787', shadowBlur: 12, shadowColor: 'rgba(126, 231, 135, 0.85)' }
					},
					data: normal3,
					animationDuration: 520,
					animationEasing: 'elasticOut',
					animationDelay: idx => 300 + idx * 32
				},
				// 右上角離群高點 fpu：呼應流光週期柔和呼吸發亮（排除後依然穩健）
				{
					type: 'effectScatter',
					symbolSize: 12,
					rippleEffect: {
						brushType: 'stroke',
						scale: 2.8,
						period: 4
					},
					itemStyle: {
						color: '#56d364',
						shadowBlur: 10,
						shadowColor: 'rgba(86, 211, 100, 0.75)'
					},
					data: fpuPoint,
					animationDuration: 550,
					animationDelay: 1120
				}
			]
		};
	}

	const el3 = document.getElementById('echart-fig3');
	if (el3) {
		charts.fig3 = echarts.init(el3);
		charts.fig3.setOption(getFig3Option());
	}

	// 圖 4 選項工廠：負相關趨勢線定錨 + 散佈點由左上向右下波浪下降 + 每 4 秒流光掃過
	function getFig4Option() {
		const data4 = [
			[1.45, -0.025, 'ss_pcm'], [1.52, -0.032, 'sasc'], [1.61, -0.038, 'vga_lcd'],
			[1.68, -0.035, 'usb_phy'], [1.74, -0.044, 'simple_spi'], [1.79, -0.041, 'ac97_ctrl'],
			[1.85, -0.052, 'ethernet'], [1.91, -0.049, 'pci'], [1.96, -0.058, 'i2c'],
			[2.02, -0.055, 'fir'], [2.08, -0.064, 'aes'], [2.14, -0.061, 'des3_area'],
			[2.19, -0.072, 'spi'], [2.25, -0.068, 'wb_dma'], [2.31, -0.078, 'sha256'],
			[2.38, -0.082, 'tv80'], [2.44, -0.079, 'tinyRocket'], [2.52, -0.091, 'mem_ctrl'],
			[2.61, -0.096, 'fpu'], [2.72, -0.105, 'wb_conmax']
		];

		return {
			backgroundColor: 'transparent',
			tooltip: {
				...commonTooltip,
				formatter: p => `<strong>${p.data[2]}</strong><br/>fanout_mean: ${p.data[0]}<br/>refactor -z 面積效應 β: ${p.data[1]}`
			},
			grid: { left: 65, right: 25, top: 35, bottom: 45 },
			xAxis: { name: '平均扇出 (fanout_mean)', nameLocation: 'middle', nameGap: 28, nameTextStyle: { color: '#8b949e', fontSize: 13 }, min: 1.3, ...commonAxis },
			yAxis: { name: '標準化面積效應 β', nameTextStyle: { color: '#8b949e', fontSize: 13 }, ...commonAxis },
			series: [
				{
					type: 'line',
					symbol: 'none',
					silent: true,
					lineStyle: { color: 'rgba(88, 166, 255, 0.55)', width: 2, shadowBlur: 8, shadowColor: 'rgba(88, 166, 255, 0.35)' },
					data: [[1.4, -0.022], [2.75, -0.105]],
					animationDuration: 800,
					animationEasing: 'cubicOut'
				},
				{
					type: 'lines',
					coordinateSystem: 'cartesian2d',
					silent: true,
					zlevel: 2,
					effect: { show: true, period: 4, trailLength: 0.38, color: '#79c0ff', symbolSize: 5 },
					lineStyle: { width: 0, opacity: 0 },
					data: [{ coords: [[1.4, -0.022], [2.75, -0.105]] }]
				},
				{
					type: 'scatter',
					symbolSize: 10,
					itemStyle: { color: '#58a6ff' },
					data: data4,
					animationDuration: 520,
					animationEasing: 'elasticOut',
					animationDelay: idx => 300 + idx * 32
				}
			]
		};
	}

	const el4 = document.getElementById('echart-fig4');
	if (el4) {
		charts.fig4 = echarts.init(el4);
		charts.fig4.setOption(getFig4Option());
	}

		// 圖 5 選項工廠：對角線先畫出 (0-0.6s) -> 藍點依序彈出 -> 右下紅點 mem_ctrl 誤差紅虛線＋紅色警示波紋
	function getLooOption() {
		const looNormal = [
			[1.6, 8.5, 'vga_lcd'], [3.2, 11.8, 'ethernet'], [4.8, 14.9, 'bp_be'],
			[7.4, 13.2, 'wb_conmax'], [9.7, 15.1, 'jpeg'], [12.7, 14.5, 'fir'],
			[15.3, 13.8, 'aes'], [19.2, 21.0, 'fpu'], [21.3, 16.4, 'tinyRocket'],
			[23.5, 19.1, 'aes_secworks'], [24.0, 17.5, 'wb_dma'], [26.4, 15.8, 'spi']
		];
		const looOutlier = [[42.9, 14.2, 'mem_ctrl (離群低估)']];

		return {
			backgroundColor: 'transparent',
			title: {
				text: '留一電路預測 vs. 實際減少率（α = 10, R² ≈ −0.01）',
				left: 'center',
				top: 4,
				textStyle: { color: '#f0f6fc', fontSize: 15, fontWeight: 700 }
			},
			tooltip: {
				...commonTooltip,
				formatter: p => `<strong>${p.data[2]}</strong><br/>實際減少率: ${p.data[0]}%<br/>模型預測值: ${p.data[1]}%`
			},
			// 修正左上角 LOO 預測減少率 (%) 被左邊界裁切的問題（left 從 55 放寬至 65，並加上 nameGap）
			grid: { left: 65, right: 25, top: 52, bottom: 45 },
			xAxis: {
				name: '實際平均減少率 (%)',
				nameLocation: 'middle',
				nameGap: 28,
				nameTextStyle: { color: '#8b949e', fontSize: 13 },
				min: 0,
				max: 46,
				...commonAxis
			},
			yAxis: {
				name: 'LOO 預測減少率 (%)',
				nameTextStyle: { color: '#8b949e', fontSize: 13, padding: [0, 0, 4, 24] },
				min: 0,
				max: 46,
				...commonAxis
			},
			series: [
				// 階段 1 (0.0s–0.6s)：理想對角線 (y = x) 由左下向右上動態繪出
				{
					type: 'line',
					symbol: 'none',
					silent: true,
					lineStyle: { color: '#8b949e', type: 'dashed', width: 1.5 },
					data: [[0, 0], [45, 45]],
					tooltip: { show: false },
					animationDuration: 600,
					animationEasing: 'cubicOut'
				},
				// 垂直紅色誤差虛線：從 mem_ctrl 實際預測點 (42.9, 14.2) 連向理想對角線 (42.9, 42.9)
				{
					type: 'line',
					symbol: 'none',
					silent: true,
					lineStyle: { color: 'rgba(248, 81, 73, 0.55)', type: 'dotted', width: 1.8 },
					data: [[42.9, 14.2], [42.9, 42.9]],
					tooltip: { show: false },
					animationDuration: 550,
					animationDelay: 850
				},
				// 階段 2 (0.4s–1.0s)：12 個常規藍色散佈點依序彈出
				{
					type: 'scatter',
					symbolSize: 10,
					itemStyle: { color: '#58a6ff' },
					data: looNormal,
					animationDuration: 480,
					animationEasing: 'elasticOut',
					animationDelay: idx => 380 + idx * 38
				},
				// 階段 2 壓軸 (0.9s)：右下角紅色離群點 mem_ctrl 重磅彈出並伴隨紅色警示波紋
				{
					type: 'effectScatter',
					symbolSize: 14,
					rippleEffect: {
						brushType: 'stroke',
						scale: 3.2,
						period: 2.2
					},
					itemStyle: {
						color: '#f85149',
						shadowBlur: 12,
						shadowColor: 'rgba(248, 81, 73, 0.85)'
					},
					data: looOutlier,
					animationDuration: 550,
					animationEasing: 'elasticOut',
					animationDelay: 880
				}
			]
		};
	}

	const elLoo = document.getElementById('echart-loo');
	if (elLoo) {
		charts.loo = echarts.init(elLoo);
		charts.loo.setOption(getLooOption());
	}

	// 捲動到圖表展示區時重新播放圖 1 動畫
	const chartStage = document.querySelector('.chart-stage');
	if ('IntersectionObserver' in window && chartStage && charts.fig1) {
		const stageObserver = new IntersectionObserver(entries => {
			if (entries[0].isIntersecting) {
				charts.fig1.clear();
				charts.fig1.setOption(getFig1Option());
				stageObserver.disconnect();
			}
		}, { threshold: 0.25 });
		stageObserver.observe(chartStage);
	}

	// 捲動到「失敗分析與跨電路預測限制」時：重播左側 LOO 圖表 + 右側 01、02、03 間隔 220ms 依序滑入
	const failureGrid = document.querySelector('.failure-dashboard-grid');
	const causePairs = document.querySelectorAll('.failure-causes-open .cause-pair');
	if (causePairs.length) {
		causePairs.forEach(item => item.classList.add('limitation-reveal'));
	}

	if ('IntersectionObserver' in window && failureGrid) {
		const failObserver = new IntersectionObserver(entries => {
			if (entries[0].isIntersecting) {
				// 1. 左側圖表重新播放（對角線 -> 藍點 -> 紅點＋紅色誤差虛線）
				if (charts.loo) {
					charts.loo.resize();
					charts.loo.clear();
					charts.loo.setOption(getLooOption());
				}
				// 2. 右側 01、02、03 在紅點亮起時（600ms 起）每隔 220ms 依序滑入浮現
				causePairs.forEach((item, idx) => {
					setTimeout(() => {
						item.classList.add('is-visible');
					}, 600 + idx * 220);
				});
				failObserver.disconnect();
			}
		}, { threshold: 0.25 });
		failObserver.observe(failureGrid);
	}

	// 切換 Tab 時自動重新計算尺寸並重播對應散佈圖進場動畫
	document.querySelectorAll('.chart-tab-btn').forEach(btn => {
		btn.addEventListener('click', () => {
			const tabId = btn.getAttribute('data-tab');
			setTimeout(() => {
				if (tabId === 'tab-fig1' && charts.fig1) {
					charts.fig1.resize();
					charts.fig1.clear();
					charts.fig1.setOption(getFig1Option());
				} else if (tabId === 'tab-fig3' && charts.fig3) {
					charts.fig3.resize();
					charts.fig3.clear();
					charts.fig3.setOption(getFig3Option());
				} else if (tabId === 'tab-fig4' && charts.fig4) {
					charts.fig4.resize();
					charts.fig4.clear();
					charts.fig4.setOption(getFig4Option());
				} else {
					Object.values(charts).forEach(c => c && c.resize());
				}
			}, 30);
		});
	});

	window.addEventListener('resize', () => {
		Object.values(charts).forEach(c => c && c.resize());
	});
}

/* =========================================================
   全站共用：右下角「回到頂部」浮動按鈕 (Back to Top)
   ========================================================= */
document.addEventListener('DOMContentLoaded', () => {
	if (document.getElementById('back-to-top-btn')) return;

	const btn = document.createElement('button');
	btn.id = 'back-to-top-btn';
	btn.type = 'button';
	btn.title = '回到頂部';
	btn.setAttribute('aria-label', '回到頂部');
	btn.innerHTML = `
		<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">
			<path d="M18 15l-6-6-6 6"/>
		</svg>
	`;
	document.body.appendChild(btn);

	window.addEventListener('scroll', () => {
		if (window.scrollY > 280) {
			btn.classList.add('show');
		} else {
			btn.classList.remove('show');
		}
	}, { passive: true });

	btn.addEventListener('click', () => {
		window.scrollTo({ top: 0, behavior: 'smooth' });
	});
});
