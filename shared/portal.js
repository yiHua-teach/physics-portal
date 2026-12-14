const byId = id => document.getElementById(id);
const projectOf = el => PROJECTS_DATA[el.closest('article').dataset.index];
const projects = new Map(PROJECTS_DATA.map(p => [p.id, p]));
const saved = {};
let library = false, collection = 'all';

function readList(name) {
    try {
        return JSON.parse(localStorage.getItem('portal-' + name) || '[]').filter(id => projects.has(id));
    } catch { return []; }
}
function saveList(name, ids) {
    saved[name] = ids;
    localStorage.setItem('portal-' + name, JSON.stringify(ids));
}
function setLibrary(on) {
    library = on;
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
function remember(p) {
    saveList('recent', [p.id, ...readList('recent').filter(id => id !== p.id)].slice(0, 20));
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
