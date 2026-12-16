const byId = id => document.getElementById(id);
const projectOf = el => PROJECTS_DATA[el.closest('article').dataset.index];
const projects = new Map(PROJECTS_DATA.map(p => [p.id, p]));
// Older shared lessons and the daily quiz link directly to the apparent-depth tab.
const waterImage = {
    ...projects.get('optics/refraction reflection'),
    id: 'optics/image in water', code: '734afbae', title: '水中虛像原理（視深）',
    demoUrl: 'optics/refraction%20reflection.html#waterimage'
};
const lessonProjects = new Map(projects).set(waterImage.id, waterImage);
function catalogId(id) {
    return id === waterImage.id ? 'optics/refraction reflection' : id;
}

const labs = {
    imaging: {
        name: '幾何光學成像實驗室',
        modes: [
            ['optics/lens ray diagram', '光路分析'],
            ['optics/3D lens', '3D 透鏡'],
            ['optics/mirror_physics_interactive_lab', '面鏡成像']
        ]
    },
    echo: {
        name: '回聲與聲納實驗室',
        modes: [
            ['waves/echo', '基礎・單波源'],
            ['waves/multi-source-echo', '進階・多波源']
        ]
    },
    atom: {
        name: '原子結構探索實驗室',
        modes: [
            ['modern-physics/atomic-model-evolution', '原子模型'],
            ['modern-physics/thomson-cathode-ray-3d', '陰極射線'],
            ['modern-physics/rutherford-scattering', 'α 粒子散射']
        ]
    },
    magnetism: {
        name: '電流磁效應實驗室',
        modes: [
            ['electromagnetism/magnetic-field-3d', '3D 磁場與切面'],
            ['electromagnetism/ampere-right-hand-3d', '安培右手定律']
        ]
    },
    idealGas: {
        name: '理想氣體微觀與巨觀實驗室',
        modes: [
            ['thermodynamics/04-ideal-gas-kinetic', '微觀・分子運動'],
            ['thermodynamics/07-ideal-gas-blackboard', '巨觀・模擬黑板']
        ]
    }
};
const heatTopics = [
    ['溫度與熱量', ['01-thermometer-equilibrium', '02-heating-curve-latent-heat', '10-equilibrium-weighted-average']],
    ['熱的傳播', ['03-conduction-bimetal', '08-convection-water', '09-thermal-radiation']],
    ['生活應用', ['06-heat-transfer-house']],
    ['氣體與熱力學', ['04-ideal-gas-kinetic', '07-ideal-gas-blackboard', '05-first-law-pv-cycle']]
].map(([name, files]) => ({name, ids: files.map(file => 'thermodynamics/' + file)}));
const transferTopic = heatTopics[1];
const heatPath = [...transferTopic.ids, ...heatTopics[2].ids];
const topicOf = id => heatTopics.find(topic => topic.ids.includes(id));
const labOf = id => Object.values(labs).find(lab => lab.modes.some(([key]) => key === id));
function topicKeywords(id) {
    const lab = labOf(id);
    if (lab) return [topicOf(id)?.name, lab.name, lab.modes.find(([key]) => key === id)[1]].join(' ');
    if (id === 'optics/refraction reflection') return '折射定律 水中虛像 視深';
    return topicOf(id)?.name || '';
}

function modeButtons(lab, current, handler) {
    return lab.modes.map(([id,label], i) =>
        `<button class="action" aria-pressed="${id === current}" onclick="${handler}(${i},this)">${label}</button>`
    ).join('');
}
function selectMode(i, button) {
    const lab = labOf(projectOf(button).id);
    const next = projects.get(lab.modes[i][0]);
    const card = button.closest('article');
    const host = document.createElement('div');
    host.innerHTML = renderProjectCard(next, lab);
    const replacement = host.firstElementChild;
    card.replaceWith(replacement);
    replacement.querySelector('.lab-modes [aria-pressed=true]').focus({preventScroll:true});
}

function catalogCards(items, query) {
    // A personal collection or a search must retain each individual matching lesson.
    if (collection === 'recent' || collection === 'stars' || query) {
        return items.map(p => renderProjectCard(p)).join('');
    }
    const visible = new Set(items.map(p => p.id));
    const rendered = new Set();
    function renderLabOrCard(p) {
        const lab = labOf(p.id);
        if (!lab || !lab.modes.every(([id]) => visible.has(id))) return renderProjectCard(p);
        if (rendered.has(lab)) return '';
        rendered.add(lab);
        return renderProjectCard(projects.get(lab.modes[0][0]), lab);
    }
    function renderHeatTopic(group) {
        const ids = group.ids.filter(id => visible.has(id));
        if (!ids.length) return '';
        const play = group === transferTopic && heatPath.every(id => visible.has(id))
            ? '<button class="action" onclick="startHeatPath()">▶ 傳導 → 對流 → 輻射 → 建築節能</button>' : '';
        return `<div class="topic-heading"><h3>熱學 · ${group.name}</h3>${play}</div>` +
            ids.map(id => renderLabOrCard(projects.get(id))).join('');
    }
    return items.map(p => {
        if (!topicOf(p.id)) return renderLabOrCard(p);
        if (rendered.has(heatTopics)) return '';
        rendered.add(heatTopics);
        return heatTopics.map(renderHeatTopic).join('');
    }).join('');
}

function startHeatPath() {
    sequence = heatPath;
    teach(0);
}
function startLab(button) {
    const {id} = projectOf(button);
    const lab = labOf(id);
    sequence = lab.modes.map(([key]) => key);
    byId('stage-modes').innerHTML = modeButtons(lab, id, 'teach');
    teach(sequence.indexOf(id));
}
const saved = {};
let library = false, collection = 'all';
let levelFilter = '';
byId('level-filter').onclick = event => {
    const level = event.target.dataset.level;
    if (level === undefined) return;
    levelFilter = level;
    for (const button of event.currentTarget.children) {
        button.setAttribute('aria-pressed', button.dataset.level === level);
    }
    renderDrawerCategoryPills();
    renderProjectsList();
    byId('projects-list').scrollTop = 0;
};

function readList(name) {
    try {
        const ids = JSON.parse(localStorage.getItem('portal-' + name) || '[]');
        if (name === 'lesson') return ids.filter(id => lessonProjects.has(id));
        return [...new Set(ids.map(catalogId).filter(id => projects.has(id)))];
    } catch { return []; }
}
function saveList(name, ids) {
    saved[name] = ids;
    localStorage.setItem('portal-' + name, JSON.stringify(ids));
}
function setLibrary(on) {
    library = on;
    if (!on) requestAnimationFrame(resumeLab);
    document.body.classList.toggle('library', on);
    byId('mode').textContent = on ? '3D 實驗室' : '資源館';
    localStorage.setItem('portal-view', on ? 'grid' : 'lab');
}
function openLibrary(focus = true) {
    setLibrary(true);
    focusDeskItem('all');
    if (focus) byId('search-input').focus();
}
function toggleLibrary() {
    if (library) resetCameraAndCloseDrawer();
    else setLibrary(true);
}
function collectionItems() {
    if (collection === 'offline') return PROJECTS_DATA.filter(p => p.offline);
    return collection === 'all' ? PROJECTS_DATA : saved[collection].map(id => projects.get(id));
}
function selectList(name, render = true) {
    collection = name;
    document.querySelectorAll('[data-list]').forEach(btn => {
        btn.setAttribute('aria-pressed', btn.dataset.list === name);
    });
    if (render) {
        byId('search-input').value = '';
        switchCategoryFilter('all');
        byId('projects-list').scrollTop = 0;
    }
}
const PHYSICS_STATS_API_URL = 'https://script.google.com/macros/s/AKfycbwJWK_mvl6E7CeqA5D-_3tZsvV25nNJo_zrJ75m6EYoPzuUYbqaTdzmIRhisWBOKgWRfw/exec';
function trackPhysicsStats_(eventType, label = '') {
    try {
        if (eventType === 'visit') {
            if (sessionStorage.getItem('physics_stats_visited_v1')) return;
            sessionStorage.setItem('physics_stats_visited_v1', '1');
        }
        fetch(PHYSICS_STATS_API_URL, {
            method: 'POST',
            mode: 'no-cors',
            headers: { 'Content-Type': 'text/plain;charset=utf-8' },
            body: JSON.stringify({
                action: 'trackAppEvent',
                app: 'physics_portal',
                event: eventType,
                label: String(label || '').slice(0, 45)
            })
        }).catch(() => {});
    } catch (e) {}
}
trackPhysicsStats_('visit');

function remember(p) {
    const id = catalogId(p.id);
    const seen = readList('seen');
    if (!seen.includes(id)) saveList('seen', [...seen, id]);
    saveList('recent', [id, ...readList('recent').filter(key => key !== id)].slice(0, 20));
    if (p) trackPhysicsStats_('action', p.title || p.name || p.id || '');
}
function starItem(btn) {
    const {id} = projectOf(btn);
    const stars = readList('stars');
    const add = !stars.includes(id);
    saveList('stars', add ? [id, ...stars] : stars.filter(key => key !== id));
    btn.setAttribute('aria-pressed', add);
    if (collection === 'stars') renderProjectsList();
}
for (const key of ['stars','recent']) saved[key] = readList(key);
byId('collections').onclick = e => {
    if (e.target.dataset.list) selectList(e.target.dataset.list);
};
document.addEventListener('keydown', e => {
    if (e.key === '/' && !e.ctrlKey && !e.metaKey && !e.target.matches('input, textarea') &&
        !document.querySelector('#teacher-modal.flex, #share-modal.flex, dialog[open]')) {
        e.preventDefault();
        openLibrary();
    }
});

const lab = {};
function setDaylight(day) {
    lab.day = day;
    byId('light').textContent = day ? '夜色' : '日光';
    localStorage.setItem('lab-day', day);
    scene.background.setHex(day ? 0x98b8ce : 0x070a12);
    scene.fog.color.copy(scene.background);
    lab.sky.intensity = day ? .95 : .12;
    lab.ambient.intensity = day ? .8 : 1.35;
    mainSpotLight.color.setHex(day ? 0xffedd0 : 0xe4f3ff);
    mainSpotLight.position.x = day ? -6 : 1;
    lab.tableMat.color.setHex(day ? 0xb98559 : 0x243450);
    lab.tableMat.roughness = day ? .58 : .29;
    lab.matMaterial.color.setHex(day ? 0x486973 : 0x0f172a);
}

saved.lesson = readList('lesson');
let sequence, slide, sharedLesson;
function planCount() {
    byId('plan').textContent = '備課 (' + saved.lesson.length + ')';
}
planCount();
function toggleLesson(btn) {
    const {id} = projectOf(btn);
    const add = !saved.lesson.includes(id);
    saveList('lesson', add ? [...saved.lesson, id] : saved.lesson.filter(key => key !== id));
    btn.setAttribute('aria-pressed', add);
    btn.textContent = add ? '已加入課程' : '＋ 課程';
    planCount();
}
function showLesson(ids, expected) {
    sharedLesson = !!ids;
    sequence = ids || saved.lesson;
    byId('lesson-heading').textContent = ids ? '分享的課程' : '今天的課程';
    byId('lesson-help').textContent = ids ?
        (expected === ids.length ? '依序選擇教材即可開始。' : '部分教材已下架或連結無效。') :
        '在教材卡片按「＋ 課程」，拖曳或用箭頭排序。清單會保存在此瀏覽器。';
    drawSequence();
    byId('lesson').showModal();
}
function drawSequence() {
    byId('lesson-actions').hidden = !sequence.length;
    const list = byId('sequence');
    list.replaceChildren();
    sequence.forEach((id,i) => {
        const row = document.createElement('li');
        const title = document.createElement('button');
        title.textContent = (i+1) + '. ' + lessonProjects.get(id).title;
        title.onclick = () => teach(i);
        row.append(title);
        if (!sharedLesson) {
            row.draggable = true;
            row.ondragstart = e => e.dataTransfer.setData('text/plain', id);
            row.ondragover = e => e.preventDefault();
            row.ondrop = e => {
                e.preventDefault();
                const from = sequence.indexOf(e.dataTransfer.getData('text/plain'));
                if (from >= 0) moveLesson(from,i);
            };
            for (const [label, dest, hint] of [['↑',i-1,'上移'],['↓',i+1,'下移'],['×',null,'移除']]) {
                const btn = document.createElement('button');
                btn.className = 'action';
                btn.title = hint;
                btn.textContent = label;
                btn.disabled = dest < 0 || dest >= sequence.length;
                btn.onclick = () => moveLesson(i,dest);
                row.append(btn);
            }
        }
        list.append(row);
    });
}
function moveLesson(from,to) {
    const [id] = sequence.splice(from,1);
    if (to !== null) sequence.splice(to,0,id);
    saveList('lesson',sequence);
    planCount();
    drawSequence();
    renderProjectsList();
}
function shareLesson() {
    const url = new URL(location.pathname, location.origin === 'null' ? location.href : location.origin);
    url.hash = 'lesson=' + sequence.map(id => lessonProjects.get(id).code).join('.');
    byId('lesson').close();
    showQR('課程分享 · ' + sequence.length + ' 項教材', url.href);
}
function teach(i) {
    const p = lessonProjects.get(sequence[i]);
    if (!p) return;
    remember(p);
    slide = i;
    const modes = byId('stage-modes').children;
    Array.from(modes).forEach((btn,index) => btn.setAttribute('aria-pressed', index === i));
    byId('prev').hidden = byId('next').hidden = modes.length > 0;
    byId('slide-title').textContent = (i+1) + ' / ' + sequence.length + '　' + p.title;
    byId('prev').disabled = !i;
    byId('next').disabled = i === sequence.length-1;
    byId('popout').href = byId('demo').src = p.demoUrl;
    const stage = byId('stage');
    if (!stage.open) {
        stage.showModal();
        document.documentElement.requestFullscreen?.().catch(() => {});
    }
}
byId('stage').onclose = () => {
    // A new lab may already be open when the previous dialog's close event arrives.
    if (byId('stage').open) return;
    byId('stage-modes').replaceChildren();
    byId('demo').src = 'about:blank';
    if (document.fullscreenElement) document.exitFullscreen();
};

function resumeLab() {
    if (library || byId('stage').open) return;
    if (!hasWebGL) launchLab();
    else if (rafId === null) animate();
}
byId('stage').addEventListener('close', resumeLab);
if ('serviceWorker' in navigator && location.protocol !== 'file:') {
    navigator.serviceWorker.register('sw.js')
        .then(() => navigator.serviceWorker.ready)
        .then(() => { byId('offline').textContent = '✓ 離線教材'; })
        .catch(() => { byId('offline').textContent = '離線未就緒'; });
}
window.addEventListener('offline', () => {
    if (isDrawerOpen) selectList('offline');
});

const questions = [
    ['4bb08696','兩個等質量小球一維完全彈性碰撞，乙球原本靜止。碰撞後會如何？',
        ['甲乙一起前進','甲停下，乙以甲原來的速度前進','甲反彈，乙靜止'],1,'兩球交換速度，同時滿足動量與動能守恆。'],
    ['6ad59790','救護車朝靜止的你駛近，警笛音調會如何變化？',
        ['比聲源發出的音調高','比聲源發出的音調低','相同'],0,'聲源前方的波峰間距縮短，你每秒接收到的波峰變多。'],
    ['734afbae','從空氣中近乎垂直地看水底，硬幣看起來在哪裡？',
        ['比實際位置深','位置不變','比實際位置淺'],2,'光由水進入空氣時偏離法線，折射光反向延伸形成較淺的虛像。'],
    ['23794152','一大氣壓下，純冰與水共存並持續吸熱熔化，溫度如何變化？',
        ['維持約 0°C','逐漸上升','逐漸下降'],0,'熔化時吸收的熱量用於相變，直到冰全部熔化。'],
    ['5745507c','密閉容器內的化學反應產生氣體，容器與內容物的總質量如何變化？',
        ['增加','不變','減少'],1,'反應使原子重新排列，氣體也保留在容器內，因此總質量守恆。'],
    ['d9abde24','橫波向右傳播時，介質粒子的振動方向與傳播方向有何關係？',
        ['平行','相反','垂直'],2,'橫波的粒子在平衡位置附近沿垂直於傳播方向的方向振動。'],
    ['ca4c11a0','固定體積與粒子數的理想氣體，絕對溫度加倍，壓力會如何變化？',
        ['加倍','減半','不變'],0,'由 PV = nRT 可知，體積與莫耳數固定時，壓力和絕對溫度成正比。'],
    ['345211c0','聲速為 340 m/s，拍手後 0.5 秒聽見牆面回聲，牆距離多遠？',
        ['170 m','85 m','340 m'],1,'聲波往返共走了 170 m，單程距離是 85 m。'],
    ['92e6aa14','光線與鏡面夾角為 30°，反射角是多少？',
        ['30°','90°','60°'],2,'從法線量起，入射角是 60°，反射角也等於 60°。'],
    ['345211c0','聲波無法在哪一種環境傳播？',
        ['水中','真空中','鋼鐵中'],1,'聲音是機械波，需要介質粒子傳遞振動。']
];
function openDaily() {
    const now = new Date();
    const day = Date.UTC(now.getFullYear(),now.getMonth(),now.getDate()) / 86400000;
    const [code,prompt,options,answer,why] = questions[day % questions.length];
    const demo = [...lessonProjects.values()].find(p => p.code === code);
    const wins = new Set(JSON.parse(localStorage.getItem('portal-wins') || '[]'));
    function progress() {
        const seen = readList('seen');
        const units = new Set(seen.map(id => projects.get(id).category));
        byId('progress-text').textContent = '已開啟 ' + seen.length + ' / ' + projects.size +
            ' 項教材　·　探索 ' + units.size + ' 個單元　·　答對 ' + wins.size + ' 天';
        byId('progress-bar').max = projects.size;
        byId('progress-bar').value = seen.length;
        const badges = [['初探實驗室',seen.length,1],['跨科探索',units.size,3],['挑戰達人',wins.size,7]];
        byId('badges').replaceChildren(...badges.map(([name,count,target]) => {
            const badge = document.createElement('span');
            badge.textContent = count >= target ? '★ ' + name : name + ' ' + count + '/' + target;
            badge.classList.toggle('earned',count >= target);
            return badge;
        }));
    }
    progress();
    byId('question').textContent = prompt;
    byId('feedback').textContent = '';
    const buttons = options.map((option,i) => {
        const btn = document.createElement('button');
        btn.className = 'action';
        btn.textContent = option;
        btn.onclick = () => {
            if (i !== answer) {
                btn.disabled = true;
                byId('feedback').textContent = '再試一次，也可以先開啟實驗觀察。';
                return;
            }
            wins.add(day);
            localStorage.setItem('portal-wins', JSON.stringify([...wins]));
            buttons.forEach(b => b.disabled = true);
            btn.classList.add('correct');
            byId('feedback').textContent = '答對了！' + why;
            progress();
        };
        return btn;
    });
    byId('answers').replaceChildren(...buttons);
    if (wins.has(day)) buttons[answer].click();
    byId('experiment').hidden = !demo || (!navigator.onLine && !demo.offline);
    if (demo) {
        byId('experiment').href = demo.demoUrl;
        byId('experiment').onclick = () => { remember(demo); progress(); };
    }
    byId('daily').showModal();
}
