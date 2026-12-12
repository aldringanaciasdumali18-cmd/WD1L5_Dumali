
const STORAGE_KEYS = {
  USERS: 'studyplanner_users',
  TASKS_PREFIX: 'studyplanner_tasks_',
  SESSION: 'studyplanner_session'
};

/**
 * Database/API wrapper for localStorage operations
 * Provides a clean interface for the rest of the application
 */
const DB = (function() {
  // ==================== Private Helpers ====================

  /**
   * Safely parse JSON from localStorage
   * @param {string} key - localStorage key
   * @param {*} fallback - Default value if parsing fails
   * @returns {*} Parsed value or fallback
   */
  function getJSON(key, fallback = null) {
    try {
      const raw = localStorage.getItem(key);
      return raw ? JSON.parse(raw) : fallback;
    } catch (e) {
      console.error(`Storage read error for key "${key}":`, e);
      return fallback;
    }
  }

  /**
   * Safely stringify and save to localStorage
   * @param {string} key - localStorage key
   * @param {*} value - Value to store
   * @returns {boolean} Success status
   */
  function setJSON(key, value) {
    try {
      localStorage.setItem(key, JSON.stringify(value));
      return true;
    } catch (e) {
      console.error(`Storage write error for key "${key}":`, e);
      return false;
    }
  }

  /**
   * Generate a unique ID based on timestamp + random component
   * @returns {number} Unique ID
   */
  function generateId() {
    return Date.now() + Math.floor(Math.random() * 1000);
  }

  // ==================== User Operations ====================

  /**
   * Get all registered users
   * @returns {Array} Array of user objects
   */
  function getUsers() {
    return getJSON(STORAGE_KEYS.USERS, []);
  }

  /**
   * Save all users to localStorage
   * @param {Array} users - Array of user objects
   * @returns {boolean} Success status
   */
  function saveUsers(users) {
    return setJSON(STORAGE_KEYS.USERS, users);
  }

  /**
   * Find a user by username (case-insensitive)
   * @param {string} username - Username to search
   * @returns {Object|null} User object or null if not found
   */
  function findUser(username) {
    if (!username) return null;
    const users = getUsers();
    const normalized = username.toLowerCase().trim();
    return users.find(u => u.username.toLowerCase() === normalized) || null;
  }

  /**
   * Find a user by email (case-insensitive)
   * @param {string} email - Email to search
   * @returns {Object|null} User object or null if not found
   */
  function findUserByEmail(email) {
    if (!email) return null;
    const users = getUsers();
    const normalized = email.toLowerCase().trim();
    return users.find(u => u.email.toLowerCase() === normalized) || null;
  }

  /**
   * Create a new user account
   * @param {Object} userData - User data {fullName, username, email, password}
   * @returns {Object} Result {success: boolean, user?: Object, error?: string}
   */
  function createUser(userData) {
    const users = getUsers();

    // Check for existing username
    if (findUser(userData.username)) {
      return { success: false, error: 'Username is already taken' };
    }

    // Check for existing email
    if (findUserByEmail(userData.email)) {
      return { success: false, error: 'Email is already registered' };
    }

    // Create user object (without confirmPassword)
    const newUser = {
      fullName: userData.fullName.trim(),
      username: userData.username.trim(),
      email: userData.email.toLowerCase().trim(),
      password: userData.password, // In production, this should be hashed!
      createdAt: new Date().toISOString()
    };

    users.push(newUser);
    const saved = saveUsers(users);

    if (saved) {
      return { success: true, user: newUser };
    }
    return { success: false, error: 'Failed to save user' };
  }

  // ==================== Session Operations ====================

  /**
   * Get current session username
   * @returns {string|null} Username or null if not logged in
   */
  function getSession() {
    return getJSON(STORAGE_KEYS.SESSION, null);
  }

  /**
   * Set current session (login)
   * @param {string} username - Username to set as active session
   * @returns {boolean} Success status
   */
  function setSession(username) {
    return setJSON(STORAGE_KEYS.SESSION, username);
  }

  /**
   * Clear current session (logout)
   * @returns {boolean} Success status
   */
  function clearSession() {
    return localStorage.removeItem(STORAGE_KEYS.SESSION);
  }

  /**
   * Get current user object from session
   * @returns {Object|null} User object or null if not logged in
   */
  function currentUser() {
    const username = getSession();
    return username ? findUser(username) : null;
  }

  // ==================== Task Operations ====================

  /**
   * Get tasks for a specific user
   * @param {string} username - Username
   * @returns {Array} Array of task objects
   */
  function getTasks(username) {
    if (!username) return [];
    return getJSON(STORAGE_KEYS.TASKS_PREFIX + username, []);
  }

  /**
   * Save tasks for a specific user
   * @param {string} username - Username
   * @param {Array} tasks - Array of task objects
   * @returns {boolean} Success status
   */
  function saveTasks(username, tasks) {
    if (!username) return false;
    return setJSON(STORAGE_KEYS.TASKS_PREFIX + username, tasks);
  }

  /**
   * Add a new task for a user
   * @param {string} username - Username
   * @param {Object} taskData - Task data {title, subject, due, priority}
   * @returns {Object} Result {success: boolean, task?: Object, error?: string}
   */
  function addTask(username, taskData) {
    if (!username) return { success: false, error: 'No user logged in' };

    const tasks = getTasks(username);

    const newTask = {
      id: generateId(),
      title: taskData.title.trim(),
      subject: taskData.subject.trim(),
      due: taskData.due,
      priority: taskData.priority || 'Medium',
      done: false,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    };

    tasks.push(newTask);
    const saved = saveTasks(username, tasks);

    if (saved) {
      return { success: true, task: newTask };
    }
    return { success: false, error: 'Failed to save task' };
  }

  /**
   * Toggle task completion status
   * @param {string} username - Username
   * @param {number} taskId - Task ID
   * @returns {Object} Result {success: boolean, task?: Object, error?: string}
   */
  function toggleTask(username, taskId) {
    if (!username) return { success: false, error: 'No user logged in' };

    const tasks = getTasks(username);
    const task = tasks.find(t => t.id === taskId);

    if (!task) {
      return { success: false, error: 'Task not found' };
    }

    task.done = !task.done;
    task.updatedAt = new Date().toISOString();

    const saved = saveTasks(username, tasks);
    if (saved) {
      return { success: true, task };
    }
    return { success: false, error: 'Failed to update task' };
  }

  /**
   * Delete a task
   * @param {string} username - Username
   * @param {number} taskId - Task ID
   * @returns {Object} Result {success: boolean, error?: string}
   */
  function deleteTask(username, taskId) {
    if (!username) return { success: false, error: 'No user logged in' };

    let tasks = getTasks(username);
    const initialLength = tasks.length;
    tasks = tasks.filter(t => t.id !== taskId);

    if (tasks.length === initialLength) {
      return { success: false, error: 'Task not found' };
    }

    const saved = saveTasks(username, tasks);
    if (saved) {
      return { success: true };
    }
    return { success: false, error: 'Failed to delete task' };
  }

  /**
   * Clear all completed tasks for a user
   * @param {string} username - Username
   * @returns {Object} Result {success: boolean, deletedCount?: number, error?: string}
   */
  function clearCompletedTasks(username) {
    if (!username) return { success: false, error: 'No user logged in' };

    const tasks = getTasks(username);
    const completedTasks = tasks.filter(t => t.done);
    const deletedCount = completedTasks.length;

    if (deletedCount === 0) {
      return { success: true, deletedCount: 0 };
    }

    const remainingTasks = tasks.filter(t => !t.done);
    const saved = saveTasks(username, remainingTasks);

    if (saved) {
      return { success: true, deletedCount };
    }
    return { success: false, error: 'Failed to clear completed tasks' };
  }

  // ==================== Public API ====================
  return {
    // Users
    getUsers,
    saveUsers,
    findUser,
    findUserByEmail,
    createUser,

    // Session
    getSession,
    setSession,
    clearSession,
    currentUser,

    // Tasks
    getTasks,
    saveTasks,
    addTask,
    toggleTask,
    deleteTask,
    clearCompletedTasks
  };
})();

