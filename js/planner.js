
(function() {
  'use strict';

  // ==================== State ====================
  let tasks = [];
  let activeFilter = 'all'; // 'all', 'pending', 'done'
  let searchQuery = '';

  // ==================== DOM Elements ====================
  // Navigation
  const userNameEl = document.getElementById('userName');
  const logoutBtn = document.getElementById('logoutBtn');
  const searchInput = document.getElementById('searchInput');

  // Sidebar - Stats
  const statTotalEl = document.getElementById('statTotal');
  const statDoneEl = document.getElementById('statDone');
  const statLateEl = document.getElementById('statLate');

  // Sidebar - Form
  const taskForm = document.getElementById('taskForm');
  const titleInput = document.getElementById('title');
  const subjectInput = document.getElementById('subject');
  const dueInput = document.getElementById('due');
  const prioritySelect = document.getElementById('priority');
  const priorityDotEl = document.getElementById('priorityDot');
  const formMessageEl = document.getElementById('formMessage');

  // Main - Filters & List
  const filterChips = document.querySelectorAll('.filter-chip');
  const emptyStateEl = document.getElementById('emptyState');
  const taskListEl = document.getElementById('taskList');
  const clearDoneBtn = document.getElementById('clearDoneBtn');

  // ==================== Utility Functions ====================

  /**
   * Get today's date as YYYY-MM-DD string (local time)
   * @returns {string} Date string
   */
  function todayString() {
    const now = new Date();
    const year = now.getFullYear();
    const month = String(now.getMonth() + 1).padStart(2, '0');
    const day = String(now.getDate()).padStart(2, '0');
    return year + '-' + month + '-' + day;
  }

  /**
   * Format date for display
   * @param {string} dateStr - YYYY-MM-DD
   * @returns {string} Formatted date
   */
  function formatDate(dateStr) {
    const [year, month, day] = dateStr.split('-');
    const date = new Date(year, month - 1, day);
    return date.toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' });
  }

  /**
   * Check if a task is overdue
   * @param {Object} task - Task object
   * @returns {boolean}
   */
  function isOverdue(task) {
    return !task.done && task.due < todayString();
  }

  /**
   * Get priority badge class
   * @param {string} priority - Priority value
   * @returns {string} CSS class
   */
  function getPriorityBadgeClass(priority) {
    return priority.toLowerCase();
  }

  /**
   * Create SVG icon for delete button
   * @returns {string} SVG markup
   */
  function getDeleteIcon() {
    return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><polyline points="3 6 5 6 21 6"></polyline><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"></path></svg>';
  }

  /**
   * Create SVG icon for edit button (future enhancement)
   * @returns {string} SVG markup
   */
  function getEditIcon() {
    return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"></path><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"></path></svg>';
  }

  // ==================== Message/Notification System ====================

  /**
   * Show message in specified element
   * @param {HTMLElement} element - Target element
   * @param {string} text - Message text
   * @param {string} type - Message type
   * @param {number} duration - Auto-hide duration in ms (0 = no auto-hide)
   */
  function showMessage(element, text, type = 'info', duration = 0) {
    element.textContent = text;
    element.className = 'message ' + type;
    element.offsetHeight; // Trigger reflow
    element.classList.add('show');

    if (duration > 0) {
      setTimeout(() => {
        element.classList.remove('show');
        setTimeout(() => {
          element.textContent = '';
          element.className = 'message';
        }, 300);
      }, duration);
    }
  }

  /**
   * Clear message element
   * @param {HTMLElement} element - Target element
   */
  function clearMessage(element) {
    element.classList.remove('show');
    setTimeout(() => {
      element.textContent = '';
      element.className = 'message';
    }, 300);
  }

  // ==================== Data Operations ====================

  /**
   * Load tasks from storage
   */
  function loadTasks() {
    const user = DB.currentUser();
    if (user) {
      tasks = DB.getTasks(user.username) || [];
    }
  }

  /**
   * Save tasks to storage and re-render
   */
  function saveAndRender() {
    const user = DB.currentUser();
    if (user) {
      DB.saveTasks(user.username, tasks);
    }
    render();
  }

  /**
   * Add a new task
   * @param {Object} taskData - Task data
   */
  function addTask(taskData) {
    const user = DB.currentUser();
    if (!user) return;

    const result = DB.addTask(user.username, taskData);
    if (result.success) {
      tasks = DB.getTasks(user.username);
      render();
      showMessage(formMessageEl, 'Task added successfully!', 'success', 3000);
    } else {
      showMessage(formMessageEl, result.error || 'Failed to add task', 'error');
    }
  }

  /**
   * Toggle task completion
   * @param {number} taskId - Task ID
   */
  function toggleTask(taskId) {
    const user = DB.currentUser();
    if (!user) return;

    const result = DB.toggleTask(user.username, taskId);
    if (result.success) {
      tasks = DB.getTasks(user.username);
      render();
    }
  }

  /**
   * Delete a task
   * @param {number} taskId - Task ID
   */
  function deleteTask(taskId) {
    if (!confirm('Are you sure you want to delete this task?')) return;

    const user = DB.currentUser();
    if (!user) return;

    const result = DB.deleteTask(user.username, taskId);
    if (result.success) {
      tasks = DB.getTasks(user.username);
      render();
    }
  }

  /**
   * Clear all completed tasks
   */
  function clearCompletedTasks() {
    const completedCount = tasks.filter(t => t.done).length;
    if (completedCount === 0) {
      showMessage(formMessageEl, 'No completed tasks to clear', 'info', 3000);
      return;
    }

    if (!confirm('Remove all ' + completedCount + ' completed task(s)?')) return;

    const user = DB.currentUser();
    if (!user) return;

    const result = DB.clearCompletedTasks(user.username);
    if (result.success) {
      tasks = DB.getTasks(user.username);
      render();
      showMessage(formMessageEl, 'Cleared ' + result.deletedCount + ' completed task(s)', 'success', 3000);
    }
  }

  // ==================== Filtering & Search ====================

  /**
   * Get filtered and sorted tasks
   * @returns {Array} Filtered tasks
   */
  function getVisibleTasks() {
    return tasks
      .filter(task => {
        // Filter by status
        if (activeFilter === 'pending') return !task.done;
        if (activeFilter === 'done') return task.done;
        // 'all' shows everything
        return true;
      })
      .filter(task => {
        // Filter by search query
        if (!searchQuery) return true;
        const query = searchQuery.toLowerCase();
        return (
          task.title.toLowerCase().includes(query) ||
          task.subject.toLowerCase().includes(query)
        );
      })
      .sort((a, b) => {
        // Sort: overdue first, then by due date, then by priority, then by creation
        const aOverdue = isOverdue(a);
        const bOverdue = isOverdue(b);

        if (aOverdue !== bOverdue) {
          return aOverdue ? -1 : 1;
        }

        // Both same overdue status - sort by due date
        const dueCompare = a.due.localeCompare(b.due);
        if (dueCompare !== 0) return dueCompare;

        // Same due date - sort by priority (High > Medium > Low)
        const priorityOrder = { High: 0, Medium: 1, Low: 2 };
        const priorityCompare = priorityOrder[a.priority] - priorityOrder[b.priority];
        if (priorityCompare !== 0) return priorityCompare;

        // Same priority - sort by creation date (newest first)
        return new Date(b.createdAt) - new Date(a.createdAt);
      });
  }

  /**
   * Set active filter
   * @param {string} filter - Filter value
   */
  function setFilter(filter) {
    activeFilter = filter;
    updateFilterUI();
    render();
  }

  /**
   * Update filter chip UI
   */
  function updateFilterUI() {
    filterChips.forEach(chip => {
      const isActive = chip.dataset.filter === activeFilter;
      chip.classList.toggle('active', isActive);
      chip.setAttribute('aria-selected', isActive);
    });
  }

  // ==================== Rendering ====================

  /**
   * Update stats cards
   */
  function updateStats() {
    const today = todayString();
    const total = tasks.length;
    const done = tasks.filter(t => t.done).length;
    const late = tasks.filter(t => !t.done && t.due < today).length;

    statTotalEl.textContent = total;
    statDoneEl.textContent = done;
    statLateEl.textContent = late;
  }

  /**
   * Render task list
   */
  function renderTaskList() {
    const visibleTasks = getVisibleTasks();
    const today = todayString();

    // Clear list
    taskListEl.innerHTML = '';

    // Show/hide empty state
    if (visibleTasks.length === 0) {
      emptyStateEl.classList.remove('hidden');
      if (tasks.length === 0) {
        emptyStateEl.querySelector('.empty-title').textContent = 'No tasks yet';
        emptyStateEl.querySelector('.empty-text').textContent = 'Add your first task to get started';
        emptyStateEl.querySelector('.empty-icon').textContent = '📝';
      } else {
        emptyStateEl.querySelector('.empty-title').textContent = 'No tasks in this view';
        emptyStateEl.querySelector('.empty-text').textContent = activeFilter === 'all'
          ? 'Try adjusting your search or filters'
          : 'No ' + activeFilter + ' tasks found';
        emptyStateEl.querySelector('.empty-icon').textContent = '🔍';
      }
      return;
    }

    emptyStateEl.classList.add('hidden');

    // Render each task
    visibleTasks.forEach(task => {
      const isLate = isOverdue(task);
      const formattedDate = formatDate(task.due);

      const li = document.createElement('li');
      li.className = 'task-item' +
        (task.done ? ' done' : '') +
        (isLate ? ' late' : '');
      li.dataset.id = task.id;
      li.dataset.priority = task.priority;

      li.innerHTML =
        '<input type="checkbox" class="task-checkbox" aria-label="Mark as ' + (task.done ? 'pending' : 'done') + '"' + (task.done ? ' checked' : '') + '>' +
        '<div class="task-content">' +
          '<span class="task-title">' + escapeHtml(task.title) + '</span>' +
          '<div class="task-meta">' +
            '<span class="task-meta-item"><span class="priority-badge ' + getPriorityBadgeClass(task.priority) + '">' + task.priority + '</span></span>' +
            '<span class="task-meta-item">📚 ' + escapeHtml(task.subject) + '</span>' +
            '<span class="task-meta-item' + (isLate ? ' late' : '') + '">📅 ' + formattedDate + (isLate ? ' (OVERDUE)' : '') + '</span>' +
          '</div>' +
        '</div>' +
        '<div class="task-actions">' +
          '<button type="button" class="task-btn delete" aria-label="Delete task" title="Delete">' + getDeleteIcon() + '</button>' +
        '</div>';

      taskListEl.appendChild(li);
    });
  }

  /**
   * Escape HTML to prevent XSS
   * @param {string} text - Text to escape
   * @returns {string} Escaped text
   */
  function escapeHtml(text) {
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
  }

  /**
   * Full render cycle
   */
  function render() {
    updateStats();
    renderTaskList();
    updateFilterUI();
  }

  // ==================== Event Handlers ====================

  /**
   * Handle task form submission
   * @param {Event} event - Submit event
   */
  function handleAddTask(event) {
    event.preventDefault();
    clearMessage(formMessageEl);

    const title = titleInput.value.trim();
    const subject = subjectInput.value.trim();
    const due = dueInput.value;
    const priority = prioritySelect.value;

    // Validation
    if (!title || !subject || !due) {
      showMessage(formMessageEl, 'Please fill in all required fields', 'error');
      if (!title) titleInput.focus();
      else if (!subject) subjectInput.focus();
      else dueInput.focus();
      return;
    }

    // Check if due date is in the past (warning only)
    if (due < todayString()) {
      if (!confirm('The due date is in the past. Add anyway?')) {
        dueInput.focus();
        return;
      }
    }

    addTask({ title, subject, due, priority });

    // Reset form
    taskForm.reset();
    prioritySelect.value = 'Medium';
    updatePriorityDot();
    titleInput.focus();
  }

  /**
   * Handle clicks on task list (event delegation)
   * @param {Event} event - Click event
   */
  function handleTaskListClick(event) {
    const taskItem = event.target.closest('.task-item');
    if (!taskItem) return;

    const taskId = Number(taskItem.dataset.id);

    // Checkbox toggle
    if (event.target.matches('.task-checkbox')) {
      toggleTask(taskId);
      return;
    }

    // Delete button
    if (event.target.closest('.task-btn.delete')) {
      deleteTask(taskId);
      return;
    }
  }

  /**
   * Handle filter chip clicks
   * @param {Event} event - Click event
   */
  function handleFilterClick(event) {
    const chip = event.target.closest('.filter-chip');
    if (!chip) return;

    setFilter(chip.dataset.filter);
  }

  /**
   * Handle search input
   * @param {Event} event - Input event
   */
  function handleSearch(event) {
    searchQuery = event.target.value.trim();
    render();
  }

  /**
   * Update priority preview dot
   */
  function updatePriorityDot() {
    if (priorityDotEl) {
      priorityDotEl.dataset.priority = prioritySelect.value;
    }
  }

  /**
   * Handle logout
   */
  function handleLogout() {
    if (confirm('Are you sure you want to log out?')) {
      DB.clearSession();
      window.location.href = 'login.html';
    }
  }

  // ==================== Initialization ====================

  function init() {
    // Page guard - redirect if not logged in
    const user = DB.currentUser();
    if (!user) {
      window.location.href = 'login.html';
      return;
    }

    // Set user name
    userNameEl.textContent = user.fullName.split(' ')[0];

    // Set minimum due date to today
    dueInput.min = todayString();
    dueInput.value = todayString();

    // Load tasks
    loadTasks();

    // Initial render
    render();

    // Event listeners
    taskForm.addEventListener('submit', handleAddTask);
    taskListEl.addEventListener('click', handleTaskListClick);
    document.getElementById('filters').addEventListener('click', handleFilterClick);
    clearDoneBtn.addEventListener('click', clearCompletedTasks);
    logoutBtn.addEventListener('click', handleLogout);

    if (searchInput) {
      searchInput.addEventListener('input', handleSearch);
    }

    prioritySelect.addEventListener('change', updatePriorityDot);
    updatePriorityDot();

    // Keyboard shortcuts
    document.addEventListener('keydown', function(e) {
      // Focus search with Ctrl/Cmd + K
      if ((e.ctrlKey || e.metaKey) && e.key === 'k') {
        e.preventDefault();
        if (searchInput) searchInput.focus();
      }
      // Escape clears search
      if (e.key === 'Escape' && searchInput && searchInput === document.activeElement) {
        searchInput.value = '';
        searchQuery = '';
        render();
        searchInput.blur();
      }
    });

    console.log('StudyPlanner initialized for', user.username);
  }

  // Start when DOM is ready
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }

})();