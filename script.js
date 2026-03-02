// ===== Theme Toggle =====
const themeToggle = document.getElementById('theme-toggle');
themeToggle.addEventListener('click', () => {
    document.body.classList.toggle('dark-mode');
    localStorage.setItem('theme', document.body.classList.contains('dark-mode') ? 'dark' : 'light');
});
if (localStorage.getItem('theme') === 'dark') document.body.classList.add('dark-mode');

// ===== State =====
let boards = JSON.parse(localStorage.getItem('boards')) || [];
let activeBoardId = null;
let editingTaskId = null;

function save() {
    localStorage.setItem('boards', JSON.stringify(boards));
}

function getActiveBoard() {
    return boards.find(b => b.id === activeBoardId);
}

// ===== DOM Elements =====
const boardList = document.getElementById('board-list');
const mainContent = document.getElementById('main-content');
const emptyState = document.getElementById('empty-state');
const taskGrid = document.getElementById('task-grid');
const searchInput = document.getElementById('search-task');

// Board Modal
const boardModalOverlay = document.getElementById('board-modal-overlay');
const boardNameInput = document.getElementById('board-name-input');
const boardConfirm = document.getElementById('board-confirm');
const boardCancel = document.getElementById('board-cancel');

// Task Modal
const taskModalOverlay = document.getElementById('task-modal-overlay');
const taskTitleInput = document.getElementById('task-title-input');
const taskDescInput = document.getElementById('task-desc-input');
const taskPriorityInput = document.getElementById('task-priority-input');
const taskStatusInput = document.getElementById('task-status-input');
const taskDueInput = document.getElementById('task-due-input');
const taskConfirm = document.getElementById('task-confirm');
const taskCancel = document.getElementById('task-cancel');
const taskModalTitle = document.getElementById('task-modal-title');

// ===== Render Boards in Sidebar =====
function renderBoards() {
    boardList.innerHTML = '';
    if (boards.length === 0) {
        boardList.innerHTML = '<li class="board-empty">No boards yet</li>';
        return;
    }
    boards.forEach(board => {
        const li = document.createElement('li');
        li.className = 'board-item' + (board.id === activeBoardId ? ' active' : '');
        li.textContent = board.name;
        li.dataset.id = board.id;
        li.addEventListener('click', () => {
            activeBoardId = board.id;
            renderBoards();
            renderTasks();
        });
        // Drop target for drag & drop
        li.addEventListener('dragover', (e) => { e.preventDefault(); li.classList.add('drag-over'); });
        li.addEventListener('dragleave', () => li.classList.remove('drag-over'));
        li.addEventListener('drop', (e) => {
            e.preventDefault();
            li.classList.remove('drag-over');
            const taskId = e.dataTransfer.getData('text/plain');
            const sourceBoard = boards.find(b => b.tasks.some(t => t.id === taskId));
            if (!sourceBoard || sourceBoard.id === board.id) return;
            const task = sourceBoard.tasks.find(t => t.id === taskId);
            sourceBoard.tasks = sourceBoard.tasks.filter(t => t.id !== taskId);
            board.tasks.push(task);
            save();
            renderTasks(searchInput.value);
        });
        boardList.appendChild(li);
    });
}

// ===== Render Tasks in Main Area =====
function renderTasks(filter = '') {
    const board = getActiveBoard();
    if (!board) {
        emptyState.style.display = 'flex';
        taskGrid.style.display = 'none';
        taskGrid.innerHTML = '';
        return;
    }
    emptyState.style.display = 'none';
    taskGrid.style.display = 'grid';

    const filtered = board.tasks.filter(t =>
        t.title.toLowerCase().includes(filter.toLowerCase()) ||
        t.description.toLowerCase().includes(filter.toLowerCase())
    );

    if (filtered.length === 0) {
        taskGrid.innerHTML = `<div class="no-tasks">${filter ? 'No tasks match your search.' : 'No tasks yet. Click "Add Task" to create one.'}</div>`;
        return;
    }
    taskGrid.innerHTML = '';
    filtered.forEach(task => {
        const card = document.createElement('div');
        card.className = 'task-card';
        card.draggable = true;
        card.addEventListener('dragstart', (e) => {
            e.dataTransfer.setData('text/plain', task.id);
            card.classList.add('dragging');
        });
        card.addEventListener('dragend', () => card.classList.remove('dragging'));
        card.innerHTML = `
            <div class="task-card-header">
                <span class="task-priority priority-${task.priority}">${task.priority}</span>
                <div class="task-card-actions">
                    <button class="task-edit" data-id="${task.id}" title="Edit task">&#9998;</button>
                    <button class="task-delete" data-id="${task.id}" title="Delete task">&times;</button>
                </div>
            </div>
            <h3 class="task-card-title">${task.title}</h3>
            ${task.description ? `<p class="task-card-desc">${task.description}</p>` : ''}
            <div class="task-card-footer">
                <span class="task-status status-${task.status.replace(/\s/g, '-').toLowerCase()}">${task.status}</span>
                ${task.dueDate ? `<span class="task-due">${task.dueDate}</span>` : ''}
            </div>
        `;
        card.querySelector('.task-edit').addEventListener('click', (e) => {
            e.stopPropagation();
            openEditModal(task);
        });
        card.querySelector('.task-delete').addEventListener('click', (e) => {
            e.stopPropagation();
            board.tasks = board.tasks.filter(t => t.id !== task.id);
            save();
            renderTasks(searchInput.value);
        });
        taskGrid.appendChild(card);
    });
}
// ===== Board Modal =====
document.getElementById('create-board').addEventListener('click', () => {
    boardNameInput.value = '';
    boardModalOverlay.classList.add('show');
    boardNameInput.focus();
});

boardCancel.addEventListener('click', () => boardModalOverlay.classList.remove('show'));
boardModalOverlay.addEventListener('click', (e) => {
    if (e.target === boardModalOverlay) boardModalOverlay.classList.remove('show');
});

boardConfirm.addEventListener('click', () => {
    const name = boardNameInput.value.trim();
    if (!name) return;
    const board = { id: Date.now().toString(), name, tasks: [] };
    boards.push(board);
    activeBoardId = board.id;
    save();
    renderBoards();
    renderTasks();
    boardModalOverlay.classList.remove('show');
});

boardNameInput.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') boardConfirm.click();
});
// ===== Task Modal =====
function openEditModal(task) {
    editingTaskId = task.id;
    taskModalTitle.textContent = 'Edit Task';
    taskConfirm.textContent = 'Save Changes';
    taskTitleInput.value = task.title;
    taskDescInput.value = task.description;
    taskPriorityInput.value = task.priority;
    taskStatusInput.value = task.status;
    taskDueInput.value = task.dueDate || '';
    taskModalOverlay.classList.add('show');
    taskTitleInput.focus();
}

document.getElementById('add-task').addEventListener('click', () => {
    if (!activeBoardId) {
        alert('Please select or create a board first.');
        return;
    }
    editingTaskId = null;
    taskModalTitle.textContent = 'Add New Task';
    taskConfirm.textContent = 'Add Task';
    taskTitleInput.value = '';
    taskDescInput.value = '';
    taskPriorityInput.value = 'medium';
    taskStatusInput.value = 'To Do';
    taskDueInput.value = '';
    taskModalOverlay.classList.add('show');
    taskTitleInput.focus();
});
taskCancel.addEventListener('click', () => taskModalOverlay.classList.remove('show'));
taskModalOverlay.addEventListener('click', (e) => {
    if (e.target === taskModalOverlay) taskModalOverlay.classList.remove('show');
});
taskConfirm.addEventListener('click', () => {
    const title = taskTitleInput.value.trim();
    if (!title) return;
    const board = getActiveBoard();
    if (!board) return;
    if (editingTaskId) {
        const task = board.tasks.find(t => t.id === editingTaskId);
        if (task) {
            task.title = title;
            task.description = taskDescInput.value.trim();
            task.priority = taskPriorityInput.value;
            task.status = taskStatusInput.value;
            task.dueDate = taskDueInput.value;
        }
        editingTaskId = null;
    } else {
        board.tasks.push({
            id: Date.now().toString(),
            title,
            description: taskDescInput.value.trim(),
            priority: taskPriorityInput.value,
            status: taskStatusInput.value,
            dueDate: taskDueInput.value
        });
    }
    save();
    renderTasks(searchInput.value);
    taskModalOverlay.classList.remove('show');
});
taskTitleInput.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') taskConfirm.click();
});
// ===== Delete Board =====
document.getElementById('del-board').addEventListener('click', () => {
    if (!activeBoardId) {
        alert('No board selected to delete.');
        return;
    }
    const board = getActiveBoard();
    if (confirm(`Delete board "${board.name}" and all its tasks?`)) {
        boards = boards.filter(b => b.id !== activeBoardId);
        activeBoardId = boards.length > 0 ? boards[0].id : null;
        save();
        renderBoards();
        renderTasks();
    }
});

// ===== Search =====
searchInput.addEventListener('input', () => {
    renderTasks(searchInput.value);
});

// ===== Init =====
if (boards.length > 0 && !activeBoardId) activeBoardId = boards[0].id;
renderBoards();
renderTasks();