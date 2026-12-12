
(function() {
  'use strict';

  // ==================== DOM Elements ====================
  const loginForm = document.getElementById('loginForm');
  const messageBox = document.getElementById('message');
  const usernameInput = document.getElementById('username');
  const passwordInput = document.getElementById('password');
  const togglePassword = document.getElementById('togglePassword');

  // ==================== Event Listeners ====================

  // Toggle password visibility
  if (togglePassword) {
    togglePassword.addEventListener('change', function() {
      passwordInput.type = this.checked ? 'text' : 'password';
      // Update aria-label for accessibility
      this.setAttribute('aria-label', this.checked ? 'Hide password' : 'Show password');
    });
  }

  // Form submission
  loginForm.addEventListener('submit', handleLogin);

  // Enter key in password field also submits
  passwordInput.addEventListener('keypress', function(e) {
    if (e.key === 'Enter') {
      handleLogin(e);
    }
  });

  // ==================== Functions ====================

  /**
   * Display a message to the user
   * @param {HTMLElement} element - Message container
   * @param {string} text - Message text
   * @param {string} type - Message type: 'error', 'success', 'warning', 'info'
   */
  function showMessage(element, text, type = 'info') {
    element.textContent = text;
    element.className = 'message ' + type;
    // Trigger reflow for animation if needed
    element.offsetHeight;
    element.classList.add('show');
  }

  /**
   * Clear the message
   * @param {HTMLElement} element - Message container
   */
  function clearMessage(element) {
    element.textContent = '';
    element.className = 'message';
  }

  /**
   * Set loading state on submit button
   * @param {boolean} loading - Whether form is loading
   */
  function setLoading(loading) {
    const submitBtn = loginForm.querySelector('button[type="submit"]');
    if (submitBtn) {
      submitBtn.disabled = loading;
      submitBtn.textContent = loading ? 'Signing in...' : 'Sign in';
      if (loading) {
        submitBtn.classList.add('loading');
      } else {
        submitBtn.classList.remove('loading');
      }
    }
    // Disable inputs during loading
    usernameInput.disabled = loading;
    passwordInput.disabled = loading;
    if (togglePassword) togglePassword.disabled = loading;
  }

  /**
   * Validate login form inputs
   * @param {string} username - Username value
   * @param {string} password - Password value
   * @returns {Object} Validation result {valid: boolean, error?: string}
   */
  function validateInputs(username, password) {
    if (!username.trim()) {
      return { valid: false, error: 'Please enter your username' };
    }
    if (!password) {
      return { valid: false, error: 'Please enter your password' };
    }
    return { valid: true };
  }

  /**
   * Handle login form submission
   * @param {Event} event - Submit event
   */
  function handleLogin(event) {
    event.preventDefault();
    clearMessage(messageBox);

    const username = usernameInput.value.trim();
    const password = passwordInput.value;

    // Client-side validation
    const validation = validateInputs(username, password);
    if (!validation.valid) {
      showMessage(messageBox, validation.error, 'error');
      usernameInput.focus();
      return;
    }

    setLoading(true);

    // Simulate small delay for better UX (real auth would be async)
    setTimeout(() => {
      try {
        // Look up user in database
        const user = DB.findUser(username);

        if (user && user.password === password) {
          // Successful login
          DB.setSession(user.username);
          showMessage(messageBox, 'Welcome back, ' + user.fullName.split(' ')[0] + '!', 'success');

          // Redirect to planner after short delay
          setTimeout(() => {
            window.location.href = 'planner.html';
          }, 800);
        } else {
          // Invalid credentials
          showMessage(messageBox, 'Invalid username or password', 'error');
          passwordInput.value = '';
          passwordInput.focus();
        }
      } catch (err) {
        console.error('Login error:', err);
        showMessage(messageBox, 'An error occurred. Please try again.', 'error');
      } finally {
        setLoading(false);
      }
    }, 300); // Small delay for loading state visibility
  }

  // ==================== Initialization ====================

  // Focus username field on page load
  document.addEventListener('DOMContentLoaded', function() {
    usernameInput.focus();

    // Check if already logged in
    const currentUser = DB.currentUser();
    if (currentUser) {
      window.location.href = 'planner.html';
    }
  });

})();