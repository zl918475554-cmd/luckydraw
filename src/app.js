// 状态管理
const state = {
    title: '',
    options: [],
    theme: 'classic',
    isSpinning: false,
    currentRotation: 0
};

// 物理引擎状态
const physicsState = {
    angularVelocity: 0,
    angularAcceleration: 0,
    friction: 0.98,
    minAngularVelocity: 0.001
};

// Three.js 相关对象
let scene, camera, renderer, wheelGroup, pointerLight;
let animationId = null;
let sliceMeshes = [];
let textSprites = [];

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
    wheelContainer: document.getElementById('wheel-3d-container'),
    spinBtn: document.getElementById('spin-btn'),
    saveBtn: document.getElementById('save-btn'),
    backBtn: document.getElementById('back-btn'),
    resultModal: document.getElementById('result-modal'),
    resultText: document.getElementById('result-text'),
    spinAgainBtn: document.getElementById('spin-again-btn'),
    closeModalBtn: document.getElementById('close-modal-btn')
};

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

// 初始化 Three.js 场景
function initThreeJS() {
    // 清理旧场景
    if (animationId) {
        cancelAnimationFrame(animationId);
        animationId = null;
    }
    if (renderer) {
        elements.wheelContainer.removeChild(renderer.domElement);
        renderer.dispose();
    }
    sliceMeshes = [];
    textSprites = [];

    const container = elements.wheelContainer;
    const width = container.clientWidth || 400;
    const height = container.clientHeight || 400;

    // 创建场景
    scene = new THREE.Scene();
    scene.background = null;

    // 创建相机
    camera = new THREE.PerspectiveCamera(45, width / height, 0.1, 1000);
    camera.position.set(0, 8, 0);
    camera.lookAt(0, 0, 0);
    camera.up.set(0, 0, 1);

    // 创建渲染器
    renderer = new THREE.WebGLRenderer({
        antialias: true,
        alpha: true
    });
    renderer.setSize(width, height);
    renderer.setPixelRatio(window.devicePixelRatio);
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    container.appendChild(renderer.domElement);

    // 添加灯光
    const ambientLight = new THREE.AmbientLight(0xffffff, 0.95);
    scene.add(ambientLight);

    const directionalLight = new THREE.DirectionalLight(0xffffff, 0.8);
    directionalLight.position.set(0, 10, 5);
    directionalLight.lookAt(0, 0, 0);
    scene.add(directionalLight);

    const directionalLight2 = new THREE.DirectionalLight(0xffffff, 0.5);
    directionalLight2.position.set(0, 10, -5);
    directionalLight2.lookAt(0, 0, 0);
    scene.add(directionalLight2);

    const pointLight1 = new THREE.PointLight(0xffffff, 0.6, 20);
    pointLight1.position.set(5, 5, 0);
    scene.add(pointLight1);

    const pointLight2 = new THREE.PointLight(0xffffff, 0.6, 20);
    pointLight2.position.set(-5, 5, 0);
    scene.add(pointLight2);

    // 指针位置的聚光灯，用于高亮选中区域
    pointerLight = new THREE.SpotLight(0xffffff, 1, 10, Math.PI / 8, 0.5, 1);
    pointerLight.position.set(0, 10, -3.5);
    pointerLight.target.position.set(0, 0, -3.5);
    scene.add(pointerLight);
    scene.add(pointerLight.target);

    // 创建转盘组
    wheelGroup = new THREE.Group();
    scene.add(wheelGroup);

    // 创建转盘底座
    createWheelBase();
}

// 创建转盘底座和边框
function createWheelBase() {
    // 底座圆柱体（稍大，作为边框）
    const baseGeometry = new THREE.CylinderGeometry(3.1, 3.1, 0.15, 64);
    const baseMaterial = new THREE.MeshStandardMaterial({
        color: 0x333333,
        metalness: 0.8,
        roughness: 0.2
    });
    const baseMesh = new THREE.Mesh(baseGeometry, baseMaterial);
    baseMesh.rotation.x = -Math.PI / 2;
    baseMesh.position.z = -0.1;
    baseMesh.receiveShadow = true;
    wheelGroup.add(baseMesh);

    // 内圈装饰环
    const ringGeometry = new THREE.RingGeometry(2.8, 2.95, 64);
    const ringMaterial = new THREE.MeshStandardMaterial({
        color: 0x444444,
        metalness: 0.9,
        roughness: 0.1,
        side: THREE.DoubleSide
    });
    const ringMesh = new THREE.Mesh(ringGeometry, ringMaterial);
    ringMesh.rotation.x = -Math.PI / 2;
    ringMesh.position.z = 0.01;
    wheelGroup.add(ringMesh);

    // 中心装饰
    const centerGeometry = new THREE.CylinderGeometry(0.4, 0.4, 0.12, 32);
    const centerMaterial = new THREE.MeshStandardMaterial({
        color: 0xffffff,
        metalness: 0.3,
        roughness: 0.4
    });
    const centerMesh = new THREE.Mesh(centerGeometry, centerMaterial);
    centerMesh.rotation.x = -Math.PI / 2;
    centerMesh.position.z = 0.06;
    centerMesh.castShadow = true;
    wheelGroup.add(centerMesh);

    // 中心圆点
    const dotGeometry = new THREE.CylinderGeometry(0.15, 0.15, 0.05, 16);
    const dotMaterial = new THREE.MeshStandardMaterial({
        color: 0x4a90d9,
        metalness: 0.5,
        roughness: 0.3
    });
    const dotMesh = new THREE.Mesh(dotGeometry, dotMaterial);
    dotMesh.rotation.x = -Math.PI / 2;
    dotMesh.position.z = 0.1;
    wheelGroup.add(dotMesh);
}

// 创建3D转盘扇形
function createWheelSlices() {
    const colors = themes[state.theme];
    const totalWeight = state.options.reduce((sum, opt) => sum + opt.weight, 0);

    // 清理旧的扇形
    sliceMeshes.forEach(mesh => {
        wheelGroup.remove(mesh);
        mesh.geometry.dispose();
        mesh.material.dispose();
    });
    textSprites.forEach(sprite => {
        wheelGroup.remove(sprite);
        sprite.material.map.dispose();
        sprite.material.dispose();
    });
    sliceMeshes = [];
    textSprites = [];

    let startAngle = 0;

    state.options.forEach((opt, i) => {
        const sliceAngle = (opt.weight / totalWeight) * 2 * Math.PI;
        const endAngle = startAngle + sliceAngle;
        const colorIndex = i % colors.length;

        // 创建扇形几何体（使用自定义形状）
        const shape = new THREE.Shape();
        const outerRadius = 2.8;
        const innerRadius = 0.4;

        // 计算扇形顶点
        const segments = Math.max(8, Math.floor(sliceAngle * 10));
        
        // 外圆弧
        for (let j = 0; j <= segments; j++) {
            const angle = startAngle + (sliceAngle * j / segments);
            const x = Math.cos(angle) * outerRadius;
            const y = Math.sin(angle) * outerRadius;
            if (j === 0) {
                shape.moveTo(x, y);
            } else {
                shape.lineTo(x, y);
            }
        }

        // 内圆弧（反向）
        for (let j = segments; j >= 0; j--) {
            const angle = startAngle + (sliceAngle * j / segments);
            const x = Math.cos(angle) * innerRadius;
            const y = Math.sin(angle) * innerRadius;
            shape.lineTo(x, y);
        }

        shape.closePath();

        // 挤出形状，创建3D效果
        const extrudeSettings = {
            depth: 0.1,
            bevelEnabled: true,
            bevelThickness: 0.02,
            bevelSize: 0.02,
            bevelSegments: 2
        };

        const geometry = new THREE.ExtrudeGeometry(shape, extrudeSettings);

        // 创建材质（带高光效果）
        const material = new THREE.MeshStandardMaterial({
            color: colors[colorIndex],
            metalness: 0.0,
            roughness: 0.8,
            flatShading: false,
            side: THREE.DoubleSide
        });

        const mesh = new THREE.Mesh(geometry, material);
        mesh.rotation.x = -Math.PI / 2;
        mesh.position.z = 0;
        mesh.castShadow = true;
        mesh.receiveShadow = true;

        // 保存扇形引用，用于高亮效果
        mesh.userData = {
            index: i,
            originalColor: colors[colorIndex],
            startAngle: startAngle,
            endAngle: endAngle
        };

        wheelGroup.add(mesh);
        sliceMeshes.push(mesh);

        // 创建文字精灵
        const textAngle = startAngle + sliceAngle / 2;
        const textRadius = outerRadius * 0.65;
        createTextSprite(opt.text, textAngle, textRadius, colors[colorIndex]);

        startAngle = endAngle;
    });
}

// 创建文字精灵
function createTextSprite(text, angle, radius, bgColor) {
    // 截断过长文字
    let displayText = text;
    if (displayText.length > 6) {
        displayText = displayText.substring(0, 5) + '...';
    }

    // 创建canvas绘制文字
    const canvas = document.createElement('canvas');
    const context = canvas.getContext('2d');
    canvas.width = 256;
    canvas.height = 64;

    // 计算文字颜色（对比色）
    const textColor = getContrastColor(bgColor);

    // 绘制文字
    context.font = 'bold 32px sans-serif';
    context.textAlign = 'center';
    context.textBaseline = 'middle';
    context.fillStyle = textColor;
    context.fillText(displayText, 128, 32);

    // 创建纹理
    const texture = new THREE.CanvasTexture(canvas);
    texture.needsUpdate = true;

    // 创建精灵材质
    const material = new THREE.SpriteMaterial({
        map: texture,
        transparent: true,
        opacity: 1
    });

    // 创建精灵
    const sprite = new THREE.Sprite(material);
    
    // 计算位置
    const x = Math.cos(angle) * radius;
    const y = Math.sin(angle) * radius;
    
    sprite.position.set(x, 0.06, y);
    
    // 缩放精灵
    const scaleFactor = 0.8;
    sprite.scale.set(scaleFactor, scaleFactor * 0.25, 1);

    // 旋转文字使其朝向相机并沿扇形径向
    sprite.rotation.z = angle + Math.PI / 2;

    wheelGroup.add(sprite);
    textSprites.push(sprite);
}

// 获取对比色
function getContrastColor(hexColor) {
    const r = parseInt(hexColor.slice(1, 3), 16);
    const g = parseInt(hexColor.slice(3, 5), 16);
    const b = parseInt(hexColor.slice(5, 7), 16);
    const brightness = (r * 299 + g * 587 + b * 114) / 1000;
    return brightness > 128 ? '#333333' : '#ffffff';
}

// 渲染循环
function renderLoop() {
    animationId = requestAnimationFrame(renderLoop);

    // 物理更新
    if (state.isSpinning && Math.abs(physicsState.angularVelocity) > physicsState.minAngularVelocity) {
        // 应用摩擦力
        physicsState.angularVelocity *= physicsState.friction;
        
        // 更新旋转角度
        state.currentRotation += physicsState.angularVelocity;
        
        // 归一化角度
        state.currentRotation = state.currentRotation % (2 * Math.PI);
        if (state.currentRotation < 0) state.currentRotation += 2 * Math.PI;

        // 检查是否停止
        if (Math.abs(physicsState.angularVelocity) <= physicsState.minAngularVelocity) {
            physicsState.angularVelocity = 0;
            onSpinComplete();
        }
    }

    // 始终更新3D转盘旋转（确保非旋转状态下也正确）
    if (wheelGroup) {
        wheelGroup.rotation.y = state.currentRotation;
        
        // 轻微的浮动动画，增加3D感
        const time = Date.now() * 0.001;
        wheelGroup.position.y = Math.sin(time * 0.5) * 0.02;
    }

    renderer.render(scene, camera);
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

    // 延迟初始化，确保容器已渲染
    setTimeout(() => {
        initThreeJS();
        createWheelSlices();
        renderLoop();
    }, 100);
}

// 转动转盘（物理引擎版）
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

    // 计算目标角度（让指针指向结果扇形中心）
    let angleSum = 0;
    for (let i = 0; i < resultIndex; i++) {
        angleSum += (state.options[i].weight / totalWeight) * 2 * Math.PI;
    }
    const sliceAngle = (state.options[resultIndex].weight / totalWeight) * 2 * Math.PI;
    const targetAngleInSlice = sliceAngle * 0.5; // 指向扇形中心

    // 指针在顶部（-PI/2），计算需要旋转到的角度
    // 我们需要：currentRotation + angleSum + targetAngleInSlice ≡ -PI/2 (mod 2PI)
    const targetMod = (-Math.PI / 2 - angleSum - targetAngleInSlice + 2 * Math.PI) % (2 * Math.PI);

    // 随机初始角速度（模拟用力转动）
    // 基础角速度 + 随机增量
    const baseSpinSpeed = 0.3; // 基础角速度（弧度/帧）
    const randomSpinSpeed = 0.2 + Math.random() * 0.3; // 随机增量
    physicsState.angularVelocity = baseSpinSpeed + randomSpinSpeed;

    // 计算需要旋转的总角度（至少5-8圈 + 目标偏移）
    const spins = 5 + Math.random() * 3;
    let currentMod = state.currentRotation % (2 * Math.PI);
    if (currentMod < 0) currentMod += 2 * Math.PI;

    // 计算从当前角度到目标角度需要的增量
    let deltaAngle = targetMod - currentMod;
    if (deltaAngle < 0) deltaAngle += 2 * Math.PI;

    // 加上完整的圈数
    deltaAngle += spins * 2 * Math.PI;

    // 根据目标距离调整初始加速度，模拟真实的转盘启动
    // 实际上我们可以用更简单的方法：设置一个初始的高速度，然后用摩擦力减速
    // 但为了更精确地停在目标位置，我们可以计算需要的初始速度

    // 使用物理公式：ω² = ω0² + 2αθ，但这里我们用摩擦力（指数衰减）
    // v(t) = v0 * f^t
    // θ(t) = v0 * (1 - f^t) / (1 - f)
    // 我们需要 θ(total) = deltaAngle

    // 解这个方程求v0：
    // deltaAngle = v0 * (1 - f^t) / (1 - f)
    // 当t趋近于无穷大时，f^t趋近于0
    // deltaAngle ≈ v0 / (1 - f)
    // v0 ≈ deltaAngle * (1 - f)

    // 但我们希望它在合理时间内停止，所以调整一下
    const frictionFactor = 1 - physicsState.friction;
    const calculatedVelocity = deltaAngle * frictionFactor * 1.5; // 1.5是安全系数

    // 设置初始角速度（确保足够大）
    physicsState.angularVelocity = Math.max(calculatedVelocity, baseSpinSpeed + randomSpinSpeed);

    // 保存结果索引，用于停止后显示
    state.resultIndex = resultIndex;
}

// 旋转完成回调
function onSpinComplete() {
    state.isSpinning = false;
    
    // 高亮结果扇形
    flashResult(state.resultIndex);
}

// 闪烁结果
function flashResult(index, count = 0) {
    // 高亮扇形
    if (sliceMeshes[index]) {
        const mesh = sliceMeshes[index];
        if (count % 2 === 0) {
            // 高亮：变亮
            const originalColor = new THREE.Color(mesh.userData.originalColor);
            mesh.material.color = originalColor.clone().multiplyScalar(1.5);
            mesh.material.emissive = originalColor.clone().multiplyScalar(0.3);
        } else {
            // 恢复
            mesh.material.color = new THREE.Color(mesh.userData.originalColor);
            mesh.material.emissive = new THREE.Color(0x000000);
        }
    }

    if (count >= 6) {
        // 恢复正常颜色
        if (sliceMeshes[index]) {
            sliceMeshes[index].material.color = new THREE.Color(sliceMeshes[index].userData.originalColor);
            sliceMeshes[index].material.emissive = new THREE.Color(0x000000);
        }
        
        showResult(state.options[index].text);
        return;
    }

    setTimeout(() => flashResult(index, count + 1), 200);
}

// 显示结果
function showResult(text) {
    elements.resultText.textContent = `🎉 恭喜！你抽到了：${text}`;
    elements.resultModal.style.display = 'flex';
    // 弹窗显示后才允许再次转动
    elements.spinBtn.disabled = false;
}

// 关闭弹窗
function closeModal() {
    elements.resultModal.style.display = 'none';
}

// 返回编辑
function backToEdit() {
    // 停止渲染循环
    if (animationId) {
        cancelAnimationFrame(animationId);
        animationId = null;
    }
    
    // 清理Three.js资源
    if (renderer) {
        elements.wheelContainer.removeChild(renderer.domElement);
        renderer.dispose();
        renderer = null;
    }
    sliceMeshes = [];
    textSprites = [];
    scene = null;
    camera = null;
    wheelGroup = null;

    // 重置物理状态
    physicsState.angularVelocity = 0;
    state.currentRotation = 0;
    state.isSpinning = false;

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
    <script src="https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.min.js"></script>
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
                <div id="wheel-3d-container"></div>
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
.pointer { position: absolute; top: -10px; font-size: 30px; color: var(--text-color); z-index: 10; text-shadow: 0 2px 4px rgba(0,0,0,0.2); }
#wheel-3d-container { width: 400px; height: 400px; max-width: 100%; position: relative; }
#wheel-3d-container canvas { width: 100% !important; height: 100% !important; display: block; }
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
    currentRotation: 0,
    resultIndex: 0
};

const physicsState = {
    angularVelocity: 0,
    angularAcceleration: 0,
    friction: 0.98,
    minAngularVelocity: 0.001
};

let scene, camera, renderer, wheelGroup, pointerLight;
let animationId = null;
let sliceMeshes = [];
let textSprites = [];

const themes = ${JSON.stringify(themes)};

const elements = {
    wheelContainer: document.getElementById('wheel-3d-container'),
    spinBtn: document.getElementById('spin-btn'),
    resultModal: document.getElementById('result-modal'),
    resultText: document.getElementById('result-text'),
    spinAgainBtn: document.getElementById('spin-again-btn'),
    closeModalBtn: document.getElementById('close-modal-btn')
};

// 绑定事件
elements.spinBtn.addEventListener('click', spinWheel);
elements.spinAgainBtn.addEventListener('click', () => {
    closeModal();
    spinWheel();
});
elements.closeModalBtn.addEventListener('click', closeModal);

// 初始化
setTimeout(() => {
    initThreeJS();
    createWheelSlices();
    renderLoop();
}, 100);

function initThreeJS() {
    const container = elements.wheelContainer;
    const width = container.clientWidth || 400;
    const height = container.clientHeight || 400;

    scene = new THREE.Scene();
    scene.background = null;

    camera = new THREE.PerspectiveCamera(45, width / height, 0.1, 1000);
    camera.position.set(0, 8, 0);
    camera.lookAt(0, 0, 0);
    camera.up.set(0, 0, 1);

    renderer = new THREE.WebGLRenderer({
        antialias: true,
        alpha: true
    });
    renderer.setSize(width, height);
    renderer.setPixelRatio(window.devicePixelRatio);
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    container.appendChild(renderer.domElement);

    const ambientLight = new THREE.AmbientLight(0xffffff, 0.95);
    scene.add(ambientLight);

    const directionalLight = new THREE.DirectionalLight(0xffffff, 0.8);
    directionalLight.position.set(0, 10, 5);
    directionalLight.lookAt(0, 0, 0);
    scene.add(directionalLight);

    const directionalLight2 = new THREE.DirectionalLight(0xffffff, 0.5);
    directionalLight2.position.set(0, 10, -5);
    directionalLight2.lookAt(0, 0, 0);
    scene.add(directionalLight2);

    const pointLight1 = new THREE.PointLight(0xffffff, 0.6, 20);
    pointLight1.position.set(5, 5, 0);
    scene.add(pointLight1);

    const pointLight2 = new THREE.PointLight(0xffffff, 0.6, 20);
    pointLight2.position.set(-5, 5, 0);
    scene.add(pointLight2);

    pointerLight = new THREE.SpotLight(0xffffff, 1, 10, Math.PI / 8, 0.5, 1);
    pointerLight.position.set(0, 10, -3.5);
    pointerLight.target.position.set(0, 0, -3.5);
    scene.add(pointerLight);
    scene.add(pointerLight.target);

    wheelGroup = new THREE.Group();
    scene.add(wheelGroup);

    createWheelBase();
}

function createWheelBase() {
    const baseGeometry = new THREE.CylinderGeometry(3.1, 3.1, 0.15, 64);
    const baseMaterial = new THREE.MeshStandardMaterial({
        color: 0x333333,
        metalness: 0.8,
        roughness: 0.2
    });
    const baseMesh = new THREE.Mesh(baseGeometry, baseMaterial);
    baseMesh.rotation.x = -Math.PI / 2;
    baseMesh.position.z = -0.1;
    baseMesh.receiveShadow = true;
    wheelGroup.add(baseMesh);

    const ringGeometry = new THREE.RingGeometry(2.8, 2.95, 64);
    const ringMaterial = new THREE.MeshStandardMaterial({
        color: 0x444444,
        metalness: 0.9,
        roughness: 0.1,
        side: THREE.DoubleSide
    });
    const ringMesh = new THREE.Mesh(ringGeometry, ringMaterial);
    ringMesh.rotation.x = -Math.PI / 2;
    ringMesh.position.z = 0.01;
    wheelGroup.add(ringMesh);

    const centerGeometry = new THREE.CylinderGeometry(0.4, 0.4, 0.12, 32);
    const centerMaterial = new THREE.MeshStandardMaterial({
        color: 0xffffff,
        metalness: 0.3,
        roughness: 0.4
    });
    const centerMesh = new THREE.Mesh(centerGeometry, centerMaterial);
    centerMesh.rotation.x = -Math.PI / 2;
    centerMesh.position.z = 0.06;
    centerMesh.castShadow = true;
    wheelGroup.add(centerMesh);

    const dotGeometry = new THREE.CylinderGeometry(0.15, 0.15, 0.05, 16);
    const dotMaterial = new THREE.MeshStandardMaterial({
        color: 0x4a90d9,
        metalness: 0.5,
        roughness: 0.3
    });
    const dotMesh = new THREE.Mesh(dotGeometry, dotMaterial);
    dotMesh.rotation.x = -Math.PI / 2;
    dotMesh.position.z = 0.1;
    wheelGroup.add(dotMesh);
}

function createWheelSlices() {
    const colors = themes[state.theme];
    const totalWeight = state.options.reduce((sum, opt) => sum + opt.weight, 0);

    let startAngle = 0;

    state.options.forEach((opt, i) => {
        const sliceAngle = (opt.weight / totalWeight) * 2 * Math.PI;
        const endAngle = startAngle + sliceAngle;
        const colorIndex = i % colors.length;

        const shape = new THREE.Shape();
        const outerRadius = 2.8;
        const innerRadius = 0.4;
        const segments = Math.max(8, Math.floor(sliceAngle * 10));
        
        for (let j = 0; j <= segments; j++) {
            const angle = startAngle + (sliceAngle * j / segments);
            const x = Math.cos(angle) * outerRadius;
            const y = Math.sin(angle) * outerRadius;
            if (j === 0) {
                shape.moveTo(x, y);
            } else {
                shape.lineTo(x, y);
            }
        }

        for (let j = segments; j >= 0; j--) {
            const angle = startAngle + (sliceAngle * j / segments);
            const x = Math.cos(angle) * innerRadius;
            const y = Math.sin(angle) * innerRadius;
            shape.lineTo(x, y);
        }

        shape.closePath();

        const extrudeSettings = {
            depth: 0.1,
            bevelEnabled: true,
            bevelThickness: 0.02,
            bevelSize: 0.02,
            bevelSegments: 2
        };

        const geometry = new THREE.ExtrudeGeometry(shape, extrudeSettings);

        const material = new THREE.MeshStandardMaterial({
            color: colors[colorIndex],
            metalness: 0.0,
            roughness: 0.8,
            flatShading: false,
            side: THREE.DoubleSide
        });

        const mesh = new THREE.Mesh(geometry, material);
        mesh.rotation.x = -Math.PI / 2;
        mesh.position.z = 0;
        mesh.castShadow = true;
        mesh.receiveShadow = true;

        mesh.userData = {
            index: i,
            originalColor: colors[colorIndex],
            startAngle: startAngle,
            endAngle: endAngle
        };

        wheelGroup.add(mesh);
        sliceMeshes.push(mesh);

        const textAngle = startAngle + sliceAngle / 2;
        const textRadius = outerRadius * 0.65;
        createTextSprite(opt.text, textAngle, textRadius, colors[colorIndex]);

        startAngle = endAngle;
    });
}

function createTextSprite(text, angle, radius, bgColor) {
    let displayText = text;
    if (displayText.length > 6) {
        displayText = displayText.substring(0, 5) + '...';
    }

    const canvas = document.createElement('canvas');
    const context = canvas.getContext('2d');
    canvas.width = 256;
    canvas.height = 64;

    const textColor = getContrastColor(bgColor);

    context.font = 'bold 32px sans-serif';
    context.textAlign = 'center';
    context.textBaseline = 'middle';
    context.fillStyle = textColor;
    context.fillText(displayText, 128, 32);

    const texture = new THREE.CanvasTexture(canvas);
    texture.needsUpdate = true;

    const material = new THREE.SpriteMaterial({
        map: texture,
        transparent: true,
        opacity: 1
    });

    const sprite = new THREE.Sprite(material);
    
    const x = Math.cos(angle) * radius;
    const y = Math.sin(angle) * radius;
    
    sprite.position.set(x, 0.06, y);
    
    const scaleFactor = 0.8;
    sprite.scale.set(scaleFactor, scaleFactor * 0.25, 1);

    sprite.rotation.z = angle + Math.PI / 2;

    wheelGroup.add(sprite);
    textSprites.push(sprite);
}

function getContrastColor(hexColor) {
    const r = parseInt(hexColor.slice(1, 3), 16);
    const g = parseInt(hexColor.slice(3, 5), 16);
    const b = parseInt(hexColor.slice(5, 7), 16);
    const brightness = (r * 299 + g * 587 + b * 114) / 1000;
    return brightness > 128 ? '#333333' : '#ffffff';
}

function renderLoop() {
    animationId = requestAnimationFrame(renderLoop);

    if (state.isSpinning && Math.abs(physicsState.angularVelocity) > physicsState.minAngularVelocity) {
        physicsState.angularVelocity *= physicsState.friction;
        state.currentRotation += physicsState.angularVelocity;
        state.currentRotation = state.currentRotation % (2 * Math.PI);
        if (state.currentRotation < 0) state.currentRotation += 2 * Math.PI;

        if (Math.abs(physicsState.angularVelocity) <= physicsState.minAngularVelocity) {
            physicsState.angularVelocity = 0;
            onSpinComplete();
        }
    }

    if (wheelGroup) {
        wheelGroup.rotation.y = state.currentRotation;
        
        const time = Date.now() * 0.001;
        wheelGroup.position.y = Math.sin(time * 0.5) * 0.02;
    }

    renderer.render(scene, camera);
}

function spinWheel() {
    if (state.isSpinning) return;
    state.isSpinning = true;
    elements.spinBtn.disabled = true;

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

    let angleSum = 0;
    for (let i = 0; i < resultIndex; i++) {
        angleSum += (state.options[i].weight / totalWeight) * 2 * Math.PI;
    }
    const sliceAngle = (state.options[resultIndex].weight / totalWeight) * 2 * Math.PI;
    const targetAngleInSlice = sliceAngle * 0.5;

    const targetMod = (-Math.PI / 2 - angleSum - targetAngleInSlice + 2 * Math.PI) % (2 * Math.PI);

    const baseSpinSpeed = 0.3;
    const randomSpinSpeed = 0.2 + Math.random() * 0.3;
    physicsState.angularVelocity = baseSpinSpeed + randomSpinSpeed;

    const spins = 5 + Math.random() * 3;
    let currentMod = state.currentRotation % (2 * Math.PI);
    if (currentMod < 0) currentMod += 2 * Math.PI;

    let deltaAngle = targetMod - currentMod;
    if (deltaAngle < 0) deltaAngle += 2 * Math.PI;

    deltaAngle += spins * 2 * Math.PI;

    const frictionFactor = 1 - physicsState.friction;
    const calculatedVelocity = deltaAngle * frictionFactor * 1.5;

    physicsState.angularVelocity = Math.max(calculatedVelocity, baseSpinSpeed + randomSpinSpeed);

    state.resultIndex = resultIndex;
}

function onSpinComplete() {
    state.isSpinning = false;
    flashResult(state.resultIndex);
}

function flashResult(index, count) {
    count = count === undefined ? 0 : count;
    
    if (sliceMeshes[index]) {
        const mesh = sliceMeshes[index];
        if (count % 2 === 0) {
            const originalColor = new THREE.Color(mesh.userData.originalColor);
            mesh.material.color = originalColor.clone().multiplyScalar(1.5);
            mesh.material.emissive = originalColor.clone().multiplyScalar(0.3);
        } else {
            mesh.material.color = new THREE.Color(mesh.userData.originalColor);
            mesh.material.emissive = new THREE.Color(0x000000);
        }
    }

    if (count >= 6) {
        if (sliceMeshes[index]) {
            sliceMeshes[index].material.color = new THREE.Color(sliceMeshes[index].userData.originalColor);
            sliceMeshes[index].material.emissive = new THREE.Color(0x000000);
        }
        showResult(state.options[index].text);
        return;
    }

    setTimeout(() => flashResult(index, count + 1), 200);
}

function showResult(text) {
    elements.resultText.textContent = '🎉 恭喜！你抽到了：' + text;
    elements.resultModal.style.display = 'flex';
    elements.spinBtn.disabled = false;
}

function closeModal() {
    elements.resultModal.style.display = 'none';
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
