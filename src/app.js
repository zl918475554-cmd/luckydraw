// 状态管理
const state = {
    title: '',
    options: [],
    theme: 'classic',
    isSpinning: false,
    currentRotation: 0
};

// 预设模板
const templates = {
    food: {
        title: '今天吃什么？',
        options: ['火锅', '烧烤', '沙拉', '寿司', '汉堡', '披萨']
    },
    todo: {
        title: '今天做什么？',
        options: ['学习', '运动', '游戏', '休息', '阅读', '逛街']
    },
    weekend: {
        title: '周末去哪玩？',
        options: ['电影院', '公园', '商场', '咖啡厅', '书店', '宅家']
    },
    housework: {
        title: '家务分工',
        options: ['做饭', '洗碗', '扫地', '洗衣服', '倒垃圾', '整理']
    },
    punish: {
        title: '随机惩罚',
        options: ['俯卧撑10个', '唱歌一首', '发红包', '请客吃饭', '真心话', '大冒险']
    }
};

// 主题配色
const themes = {
    classic: ['#ff6b6b', '#feca57', '#48dbfb', '#ff9ff3', '#1dd1a1', '#5f27cd', '#ff9f43', '#ee5a24', '#00d2d3', '#a55eea', '#26de81', '#fd79a8'],
    neon: ['#00ff88', '#00ffff', '#ff00ff', '#ffff00', '#ff0080', '#8000ff', '#00ff00', '#ff4000', '#0080ff', '#ff00bf', '#80ff00', '#ff8000'],
    retro: ['#d4a574', '#c4956a', '#b8860b', '#cd853f', '#a67c52', '#8b7355', '#d2b48c', '#bc8f8f', '#f4a460', '#daa520', '#b8860b', '#cd853f'],
    minimal: ['#2c3e50', '#34495e', '#7f8c8d', '#95a5a6', '#bdc3c7', '#ecf0f1', '#3498db', '#2980b9', '#1abc9c', '#16a085', '#27ae60', '#229954'],
    macaron: ['#ffb3ba', '#bae1ff', '#baffc9', '#ffffba', '#ffdfba', '#e0bbff', '#ffc9de', '#c9ffc9', '#ffc9c9', '#c9ffff', '#ffffc9', '#ffc9ff']
};

// DOM 元素
const elements = {
    editMode: document.getElementById('edit-mode'),
    playMode: document.getElementById('play-mode'),
    titleInput: document.getElementById('wheel-title'),
    optionsList: document.getElementById('options-list'),
    addOptionBtn: document.getElementById('add-option'),
    optionsError: document.getElementById('options-error'),
    generateBtn: document.getElementById('generate-btn'),
    displayTitle: document.getElementById('display-title'),
    canvas: document.getElementById('wheel-canvas'),
    spinBtn: document.getElementById('spin-btn'),
    saveBtn: document.getElementById('save-btn'),
    backBtn: document.getElementById('back-btn'),
    resultModal: document.getElementById('result-modal'),
    resultText: document.getElementById('result-text'),
    spinAgainBtn: document.getElementById('spin-again-btn'),
    closeModalBtn: document.getElementById('close-modal-btn')
};

const ctx = elements.canvas.getContext('2d');

// ID 计数器，确保每个选项 ID 唯一
let idCounter = 0;
function generateId() {
    return ++idCounter;
}

// 初始化
function init() {
    bindEvents();
    addOption('选项1');
    addOption('选项2');
}

// 绑定事件
function bindEvents() {
    // 模板按钮
    document.querySelectorAll('.template-btn').forEach(btn => {
        btn.addEventListener('click', () => applyTemplate(btn.dataset.template));
    });

    // 添加选项
    elements.addOptionBtn.addEventListener('click', () => addOption());

    // 生成转盘
    elements.generateBtn.addEventListener('click', generateWheel);

    // 开始转动
    elements.spinBtn.addEventListener('click', spinWheel);

    // 保存转盘
    elements.saveBtn.addEventListener('click', saveWheel);

    // 返回编辑
    elements.backBtn.addEventListener('click', backToEdit);

    // 弹窗按钮
    elements.spinAgainBtn.addEventListener('click', () => {
        closeModal();
        spinWheel();
    });
    elements.closeModalBtn.addEventListener('click', closeModal);

    // 主题选择
    document.querySelectorAll('input[name="theme"]').forEach(radio => {
        radio.addEventListener('change', (e) => {
            state.theme = e.target.value;
        });
    });
}

// 应用模板
function applyTemplate(templateName) {
    const template = templates[templateName];
    if (!template) return;

    state.title = template.title;
    elements.titleInput.value = template.title;

    // 清空并添加模板选项
    state.options = [];
    elements.optionsList.innerHTML = '';
    template.options.forEach(optText => {
        const id = generateId();
        state.options.push({ id, text: optText, weight: 1 });
    });
    renderOptions();
}

// 添加选项
function addOption(text = '') {
    if (state.options.length >= 12) {
        showError('最多添加12个选项');
        return;
    }

    const id = generateId();
    state.options.push({ id, text, weight: 1 });
    renderOptions();
}

// 删除选项
function deleteOption(id) {
    state.options = state.options.filter(opt => opt.id !== id);
    renderOptions();
}

// 更新选项
function updateOption(id, field, value) {
    const option = state.options.find(opt => opt.id === id);
    if (option) {
        option[field] = value;
        if (field === 'weight') {
            renderOptions();
        }
    }
}

// 渲染选项列表
function renderOptions() {
    const totalWeight = state.options.reduce((sum, opt) => sum + opt.weight, 0);

    elements.optionsList.innerHTML = state.options.map(opt => {
        const percent = totalWeight > 0 ? Math.round((opt.weight / totalWeight) * 100) : 0;
        return `
            <div class="option-item" data-id="${opt.id}">
                <input type="text" value="${escapeHtml(opt.text)}" placeholder="输入选项内容"
                    onchange="app.updateOption(${opt.id}, 'text', this.value)">
                <div class="weight-control">
                    <input type="range" min="1" max="10" value="${opt.weight}"
                        onchange="app.updateOption(${opt.id}, 'weight', parseInt(this.value))">
                    <span class="weight-percent">${percent}%</span>
                </div>
                <button class="delete-btn" onclick="app.deleteOption(${opt.id})">×</button>
            </div>
        `;
    }).join('');

    // 更新添加按钮状态
    elements.addOptionBtn.disabled = state.options.length >= 12;
}

// 显示错误
function showError(msg) {
    elements.optionsError.textContent = msg;
    setTimeout(() => {
        elements.optionsError.textContent = '';
    }, 3000);
}

// 验证选项
function validateOptions() {
    if (state.options.length < 2) {
        showError('至少需要2个选项');
        return false;
    }

    const texts = state.options.map(opt => opt.text.trim());
    if (texts.some(t => !t)) {
        showError('选项不能为空');
        return false;
    }

    const unique = new Set(texts);
    if (unique.size !== texts.length) {
        showError('选项不能重复');
        return false;
    }

    return true;
}

// 生成转盘
function generateWheel() {
    // 保存标题
    state.title = elements.titleInput.value.trim() || '幸运转盘';

    // 同步所有选项文本
    document.querySelectorAll('.option-item').forEach(item => {
        const id = parseInt(item.dataset.id);
        const input = item.querySelector('input[type="text"]');
        const option = state.options.find(opt => opt.id === id);
        if (option && input) {
            option.text = input.value.trim();
        }
    });

    if (!validateOptions()) return;

    // 切换到游玩模式
    elements.editMode.style.display = 'none';
    elements.playMode.style.display = 'block';
    elements.displayTitle.textContent = state.title;

    // 绘制转盘
    drawWheel();
}

// 绘制转盘
function drawWheel(highlightIndex = -1) {
    const canvas = elements.canvas;
    const centerX = canvas.width / 2;
    const centerY = canvas.height / 2;
    const radius = Math.min(centerX, centerY) - 10;

    ctx.clearRect(0, 0, canvas.width, canvas.height);

    const colors = themes[state.theme];
    const totalWeight = state.options.reduce((sum, opt) => sum + opt.weight, 0);
    let startAngle = state.currentRotation;

    state.options.forEach((opt, i) => {
        const sliceAngle = (opt.weight / totalWeight) * 2 * Math.PI;
        const endAngle = startAngle + sliceAngle;

        // 绘制扇形
        ctx.beginPath();
        ctx.moveTo(centerX, centerY);
        ctx.arc(centerX, centerY, radius, startAngle, endAngle);
        ctx.closePath();

        // 填充颜色
        const colorIndex = i % colors.length;
        ctx.fillStyle = colors[colorIndex];
        ctx.fill();

        // 高亮边框
        if (i === highlightIndex) {
            ctx.strokeStyle = '#fff';
            ctx.lineWidth = 4;
        } else {
            ctx.strokeStyle = '#fff';
            ctx.lineWidth = 2;
        }
        ctx.stroke();

        // 绘制文字
        const textAngle = startAngle + sliceAngle / 2;
        const textRadius = radius * 0.65;
        const textX = centerX + Math.cos(textAngle) * textRadius;
        const textY = centerY + Math.sin(textAngle) * textRadius;

        ctx.save();
        ctx.translate(textX, textY);
        ctx.rotate(textAngle + Math.PI / 2);

        // 根据背景色选择文字颜色
        ctx.fillStyle = getContrastColor(colors[colorIndex]);
        ctx.font = 'bold 14px sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';

        // 截断过长的文字
        let displayText = opt.text;
        if (displayText.length > 6) {
            displayText = displayText.substring(0, 5) + '...';
        }
        ctx.fillText(displayText, 0, 0);
        ctx.restore();

        startAngle = endAngle;
    });

    // 绘制中心圆
    ctx.beginPath();
    ctx.arc(centerX, centerY, 30, 0, 2 * Math.PI);
    ctx.fillStyle = '#fff';
    ctx.fill();
    ctx.strokeStyle = '#ddd';
    ctx.lineWidth = 2;
    ctx.stroke();
}

// 获取对比色
function getContrastColor(hexColor) {
    const r = parseInt(hexColor.slice(1, 3), 16);
    const g = parseInt(hexColor.slice(3, 5), 16);
    const b = parseInt(hexColor.slice(5, 7), 16);
    const brightness = (r * 299 + g * 587 + b * 114) / 1000;
    return brightness > 128 ? '#333' : '#fff';
}

// 转动转盘
function spinWheel() {
    if (state.isSpinning) return;
    state.isSpinning = true;
    elements.spinBtn.disabled = true;

    // 计算结果（按权重概率）
    const totalWeight = state.options.reduce((sum, opt) => sum + opt.weight, 0);
    let random = Math.random() * totalWeight;
    let resultIndex = 0;

    for (let i = 0; i < state.options.length; i++) {
        random -= state.options[i].weight;
        if (random <= 0) {
            resultIndex = i;
            break;
        }
    }

    // 计算目标角度
    let angleSum = 0;
    for (let i = 0; i < resultIndex; i++) {
        angleSum += (state.options[i].weight / totalWeight) * 2 * Math.PI;
    }
    const sliceAngle = (state.options[resultIndex].weight / totalWeight) * 2 * Math.PI;
    const targetAngleInSlice = sliceAngle * (0.3 + Math.random() * 0.4); // 指向扇形中间区域

    // 指针在顶部（-90度），计算需要旋转到的角度
    const targetAngle = -Math.PI / 2 - (angleSum + targetAngleInSlice);

    // 随机圈数 5-8 圈
    const spins = 5 + Math.random() * 3;

    // 计算从当前角度到目标角度的增量，确保正向旋转
    let delta = targetAngle - state.currentRotation;
    // 归一化到 [0, 2π) 范围，确保总是正向旋转
    delta = ((delta % (2 * Math.PI)) + 2 * Math.PI) % (2 * Math.PI);

    // 总旋转角度 = 圈数 + 到目标的角度
    const totalRotation = spins * 2 * Math.PI + delta;

    // 动画参数
    const duration = 4000;
    const startTime = performance.now();
    const startRotation = state.currentRotation;

    function animate(currentTime) {
        const elapsed = currentTime - startTime;
        const progress = Math.min(elapsed / duration, 1);

        // ease-out 缓动
        const easeOut = 1 - Math.pow(1 - progress, 3);

        state.currentRotation = startRotation + totalRotation * easeOut;
        drawWheel();

        if (progress < 1) {
            requestAnimationFrame(animate);
        } else {
            // 动画结束 - 强制设置精确的目标位置，避免浮点数累积误差
            // 确保 currentRotation % 2π = targetAngle % 2π
            const fullRotations = Math.floor((startRotation + totalRotation) / (2 * Math.PI));
            state.currentRotation = targetAngle + fullRotations * 2 * Math.PI;
            drawWheel(); // 用精确位置重绘

            state.isSpinning = false;
            elements.spinBtn.disabled = false;

            // 闪烁效果
            flashResult(resultIndex);
        }
    }

    requestAnimationFrame(animate);
}

// 闪烁结果
function flashResult(index, count = 0) {
    if (count >= 6) {
        showResult(state.options[index].text);
        return;
    }

    drawWheel(count % 2 === 0 ? index : -1);
    setTimeout(() => flashResult(index, count + 1), 200);
}

// 显示结果
function showResult(text) {
    elements.resultText.textContent = `🎉 恭喜！你抽到了：${text}`;
    elements.resultModal.style.display = 'flex';
}

// 关闭弹窗
function closeModal() {
    elements.resultModal.style.display = 'none';
}

// 返回编辑
function backToEdit() {
    elements.playMode.style.display = 'none';
    elements.editMode.style.display = 'block';
}

// 保存转盘
function saveWheel() {
    const exportState = {
        title: state.title,
        options: state.options.map(opt => ({ text: opt.text, weight: opt.weight })),
        theme: state.theme
    };

    const html = generateExportHtml(exportState);
    const blob = new Blob([html], { type: 'text/html;charset=utf-8' });
    const url = URL.createObjectURL(blob);

    const a = document.createElement('a');
    a.href = url;
    a.download = `${state.title}.html`;
    a.click();

    URL.revokeObjectURL(url);
}

// 生成导出 HTML
function generateExportHtml(exportState) {
    return `<!DOCTYPE html>
<html lang="zh-CN">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>${escapeHtml(exportState.title)}</title>
    <style>
${getExportStyles()}
    </style>
</head>
<body>
    <div class="container">
        <div class="mode">
            <h2 class="wheel-title">${escapeHtml(exportState.title)}</h2>
            <div class="wheel-container">
                <div class="pointer">▼</div>
                <canvas id="wheel-canvas" width="400" height="400"></canvas>
            </div>
            <div class="play-controls">
                <button id="spin-btn" class="primary-btn">开始转动</button>
            </div>
        </div>
        <div id="result-modal" class="modal" style="display: none;">
            <div class="modal-content">
                <div class="result-text" id="result-text"></div>
                <div class="modal-buttons">
                    <button id="spin-again-btn" class="primary-btn">再转一次</button>
                    <button id="close-modal-btn" class="secondary-btn">关闭</button>
                </div>
            </div>
        </div>
    </div>
    <script>
${getExportScript(exportState)}
    </script>
</body>
</html>`;
}

// 获取导出样式
function getExportStyles() {
    return document.querySelector('link[rel="stylesheet"]') ?
        `/* 嵌入样式 */` + getInlineStyles() :
        '';
}

// 获取内联样式（复制 styles.css 内容）
function getInlineStyles() {
    return `
* { margin: 0; padding: 0; box-sizing: border-box; }
:root {
    --bg-color: #f5f5f5;
    --card-bg: #ffffff;
    --text-color: #333333;
    --text-secondary: #666666;
    --border-color: #e0e0e0;
    --primary-color: #4a90d9;
    --primary-hover: #357abd;
    --error-color: #e74c3c;
    --shadow: 0 2px 10px rgba(0,0,0,0.1);
}
body { font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif; background: var(--bg-color); color: var(--text-color); min-height: 100vh; padding: 20px; }
.container { max-width: 600px; margin: 0 auto; }
.mode { background: var(--card-bg); border-radius: 16px; padding: 24px; box-shadow: var(--shadow); }
.wheel-title { text-align: center; font-size: 24px; margin-bottom: 20px; color: var(--text-color); }
.wheel-container { position: relative; display: flex; justify-content: center; align-items: center; margin: 20px 0; }
.pointer { position: absolute; top: -10px; font-size: 30px; color: var(--text-color); z-index: 10; }
#wheel-canvas { max-width: 100%; height: auto; }
.play-controls { display: flex; flex-direction: column; gap: 16px; align-items: center; }
.primary-btn { width: 100%; padding: 14px 24px; border: none; border-radius: 8px; background: var(--primary-color); color: white; font-size: 16px; font-weight: 600; cursor: pointer; transition: background 0.2s; }
.primary-btn:hover { background: var(--primary-hover); }
.primary-btn:disabled { background: #ccc; cursor: not-allowed; }
.secondary-btn { padding: 10px 20px; border: 2px solid var(--border-color); border-radius: 8px; background: var(--card-bg); font-size: 14px; cursor: pointer; }
.secondary-btn:hover { border-color: var(--primary-color); color: var(--primary-color); }
.modal { position: fixed; top: 0; left: 0; width: 100%; height: 100%; background: rgba(0,0,0,0.5); display: flex; justify-content: center; align-items: center; z-index: 1000; }
.modal-content { background: var(--card-bg); padding: 32px; border-radius: 16px; text-align: center; box-shadow: 0 10px 40px rgba(0,0,0,0.3); max-width: 90%; }
.result-text { font-size: 24px; font-weight: 600; margin-bottom: 24px; color: var(--text-color); }
.modal-buttons { display: flex; gap: 12px; justify-content: center; }
.modal-buttons .primary-btn, .modal-buttons .secondary-btn { width: auto; min-width: 100px; }
@media (max-width: 480px) { body { padding: 12px; } .mode { padding: 16px; } .result-text { font-size: 20px; } }
`;
}

// 获取导出脚本
function getExportScript(exportState) {
    return `
const state = {
    title: '${escapeJs(exportState.title)}',
    options: ${JSON.stringify(exportState.options)},
    theme: '${exportState.theme}',
    isSpinning: false,
    currentRotation: 0
};

const themes = ${JSON.stringify(themes)};

const canvas = document.getElementById('wheel-canvas');
const ctx = canvas.getContext('2d');
const spinBtn = document.getElementById('spin-btn');
const resultModal = document.getElementById('result-modal');
const resultText = document.getElementById('result-text');

spinBtn.addEventListener('click', spinWheel);
document.getElementById('spin-again-btn').addEventListener('click', () => {
    resultModal.style.display = 'none';
    spinWheel();
});
document.getElementById('close-modal-btn').addEventListener('click', () => {
    resultModal.style.display = 'none';
});

drawWheel();

function drawWheel(highlightIndex) {
    highlightIndex = highlightIndex === undefined ? -1 : highlightIndex;
    const centerX = canvas.width / 2;
    const centerY = canvas.height / 2;
    const radius = Math.min(centerX, centerY) - 10;

    ctx.clearRect(0, 0, canvas.width, canvas.height);

    const colors = themes[state.theme];
    const totalWeight = state.options.reduce((sum, opt) => sum + opt.weight, 0);
    let startAngle = state.currentRotation;

    state.options.forEach((opt, i) => {
        const sliceAngle = (opt.weight / totalWeight) * 2 * Math.PI;
        const endAngle = startAngle + sliceAngle;

        ctx.beginPath();
        ctx.moveTo(centerX, centerY);
        ctx.arc(centerX, centerY, radius, startAngle, endAngle);
        ctx.closePath();

        const colorIndex = i % colors.length;
        ctx.fillStyle = colors[colorIndex];
        ctx.fill();

        ctx.strokeStyle = i === highlightIndex ? '#fff' : '#fff';
        ctx.lineWidth = i === highlightIndex ? 4 : 2;
        ctx.stroke();

        const textAngle = startAngle + sliceAngle / 2;
        const textRadius = radius * 0.65;
        const textX = centerX + Math.cos(textAngle) * textRadius;
        const textY = centerY + Math.sin(textAngle) * textRadius;

        ctx.save();
        ctx.translate(textX, textY);
        ctx.rotate(textAngle + Math.PI / 2);

        const r = parseInt(colors[colorIndex].slice(1, 3), 16);
        const g = parseInt(colors[colorIndex].slice(3, 5), 16);
        const b = parseInt(colors[colorIndex].slice(5, 7), 16);
        ctx.fillStyle = (r * 299 + g * 587 + b * 114) / 1000 > 128 ? '#333' : '#fff';
        ctx.font = 'bold 14px sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        let displayText = opt.text;
        if (displayText.length > 6) displayText = displayText.substring(0, 5) + '...';
        ctx.fillText(displayText, 0, 0);
        ctx.restore();

        startAngle = endAngle;
    });

    ctx.beginPath();
    ctx.arc(centerX, centerY, 30, 0, 2 * Math.PI);
    ctx.fillStyle = '#fff';
    ctx.fill();
    ctx.strokeStyle = '#ddd';
    ctx.lineWidth = 2;
    ctx.stroke();
}

function spinWheel() {
    if (state.isSpinning) return;
    state.isSpinning = true;
    spinBtn.disabled = true;

    const totalWeight = state.options.reduce((sum, opt) => sum + opt.weight, 0);
    let random = Math.random() * totalWeight;
    let resultIndex = 0;

    for (let i = 0; i < state.options.length; i++) {
        random -= state.options[i].weight;
        if (random <= 0) { resultIndex = i; break; }
    }

    let angleSum = 0;
    for (let i = 0; i < resultIndex; i++) {
        angleSum += (state.options[i].weight / totalWeight) * 2 * Math.PI;
    }
    const sliceAngle = (state.options[resultIndex].weight / totalWeight) * 2 * Math.PI;
    const targetAngleInSlice = sliceAngle * (0.3 + Math.random() * 0.4);
    const targetAngle = -Math.PI / 2 - (angleSum + targetAngleInSlice);
    const spins = 5 + Math.random() * 3;

    // 计算从当前角度到目标角度的增量，确保正向旋转
    let delta = targetAngle - state.currentRotation;
    // 归一化到 [0, 2π) 范围
    delta = ((delta % (2 * Math.PI)) + 2 * Math.PI) % (2 * Math.PI);
    const totalRotation = spins * 2 * Math.PI + delta;

    const duration = 4000;
    const startTime = performance.now();
    const startRotation = state.currentRotation;

    function animate(currentTime) {
        const elapsed = currentTime - startTime;
        const progress = Math.min(elapsed / duration, 1);
        const easeOut = 1 - Math.pow(1 - progress, 3);
        state.currentRotation = startRotation + totalRotation * easeOut;
        drawWheel();

        if (progress < 1) {
            requestAnimationFrame(animate);
        } else {
            // 动画结束 - 强制设置精确的目标位置
            const fullRotations = Math.floor((startRotation + totalRotation) / (2 * Math.PI));
            state.currentRotation = targetAngle + fullRotations * 2 * Math.PI;
            drawWheel();
            state.isSpinning = false;
            spinBtn.disabled = false;
            flashResult(resultIndex);
        }
    }

    requestAnimationFrame(animate);
}

function flashResult(index, count) {
    count = count === undefined ? 0 : count;
    if (count >= 6) {
        resultText.textContent = '🎉 恭喜！你抽到了：' + state.options[index].text;
        resultModal.style.display = 'flex';
        return;
    }
    drawWheel(count % 2 === 0 ? index : -1);
    setTimeout(() => flashResult(index, count + 1), 200);
}
`;
}

// HTML 转义
function escapeHtml(str) {
    const div = document.createElement('div');
    div.textContent = str;
    return div.innerHTML;
}

// JS 字符串转义
function escapeJs(str) {
    return str.replace(/\\/g, '\\\\').replace(/'/g, "\\'").replace(/"/g, '\\"').replace(/\n/g, '\\n');
}

// 暴露给 HTML onclick 使用
window.app = {
    deleteOption,
    updateOption
};

// 启动
init();
