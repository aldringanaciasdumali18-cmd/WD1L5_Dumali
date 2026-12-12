
(function() {
  'use strict';

  // ==================== DOM Elements ====================
  const registerForm = document.getElementById('registerForm');
  const messageBox = document.getElementById('message');

  // Field configuration for validation loop
  const fields = [
    { id: 'fullName', label: 'Full name', type: 'text', required: true },
    { id: 'username', label: 'Username', type: 'text', required: true },
    { id: 'email', label: 'Email', type: 'email', required: true },
    { id: 'password', label: 'Password', type: 'password', required: true },
    { id: 'confirmPassword', label: 'Confirm password', type: 'password', required: true }
  ];

  // ==================== Event Listeners ====================
  registerForm.addEventListener('submit', handleRegister);

  // Real-time validation on blur
  fields.forEach(field => {
    const input = document.getElementById(field.id);
    if (input) {
      input.addEventListener('blur', () => validateField(field.id));
      input.addEventListener('input', () => {
        // Clear error when user starts typing
        if (input.classList.contains('error')) {
          input.classList.remove('error');
        }
      });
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
    element.offsetHeight; // Trigger reflow
    element.classList.add('show');
  }

  /**
   * Validate a single field
   * @param {string} fieldId - Field ID
   * @returns {boolean} True if valid
   */
  function validateField(fieldId) {
    const input = document.getElementById(fieldId);
    const fieldConfig = fields.find(f => f.id === fieldId);
    if (!input || !fieldConfig) return true;

    const value = input.value;
    let isValid = true;
    let errorMsg = '';

    // Required check
    if (fieldConfig.required && !value.trim()) {
      isValid = false;
      errorMsg = fieldConfig.label + ' is required';
    }
    // Email format
    else if (fieldConfig.type === 'email' && value.trim() && !/^\S+@\S+\.\S+$/.test(value.trim())) {
      isValid = false;
      errorMsg = 'Please enter a valid email address';
    }
    // Password length
    else if (fieldId === 'password' && value && value.length < 6) {
      isValid = false;
      errorMsg = 'Password must be at least 6 characters';
    }
    // Password match
    else if (fieldId === 'confirmPassword' && value !== document.getElementById('password').value) {
      isValid = false;
      errorMsg = 'Passwords do not match';
    }
    // Username format (alphanumeric + underscore, 3-20 chars)
    else if (fieldId === 'username' && value.trim() && !/^[a-zA-Z0-9_]{3,20}$/.test(value.trim())) {
      isValid = false;
      errorMsg = 'Username must be 3-20 characters (letters, numbers, underscore only)';
    }

    // Update UI
    if (!isValid) {
      input.classList.add('error');
      input.setAttribute('aria-invalid', 'true');
      showMessage(messageBox, errorMsg, 'error');
    } else {
      input.classList.remove('error');
      input.removeAttribute('aria-invalid');
    }

    return isValid;
  }

  /**
   * Validate all fields
   * @returns {Object} {valid: boolean, data?: Object, error?: string}
   */
  function validateAllFields() {
    const data = {};

    for (const field of fields) {
      const input = document.getElementById(field.id);
      if (!input) continue;

      // For passwords, don't trim (spaces could be intentional)
      const value = field.type === 'password' ? input.value : input.value.trim();
      data[field.id] = value;

      if (!validateField(field.id)) {
        input.focus();
        return { valid: false };
      }
    }

    return { valid: true, data };
  }

  /**
   * Set loading state on form
   * @param {boolean} loading - Whether form is loading
   */
  function setLoading(loading) {
    const submitBtn = registerForm.querySelector('button[type="submit"]');
    if (submitBtn) {
      submitBtn.disabled = loading;
      submitBtn.textContent = loading ? 'Creating account...' : 'Create account';
      if (loading) {
        submitBtn.classList.add('loading');
      } else {
        submitBtn.classList.remove('loading');
      }
    }

    // Disable all inputs during loading
    fields.forEach(field => {
      const input = document.getElementById(field.id);
      if (input) input.disabled = loading;
    });
  }

  /**
   * Handle registration form submission
   * @param {Event} event - Submit event
   */
  function handleRegister(event) {
    event.preventDefault();
    // Don't clear message immediately - let validation show its message

    // Validate all fields
    const validation = validateAllFields();
    if (!validation.valid) {
      return;
    }

    const data = validation.data;

    // Additional cross-field validations
    if (data.password !== data.confirmPassword) {
      showMessage(messageBox, 'Passwords do not match', 'error');
      document.getElementById('confirmPassword').focus();
      return;
    }

    if (data.password.length < 6) {
      showMessage(messageBox, 'Password must be at least 6 characters', 'error');
      document.getElementById('password').focus();
      return;
    }

    if (!/^\S+@\S+\.\S+$/.test(data.email)) {
      showMessage(messageBox, 'Please enter a valid email address', 'error');
      document.getElementById('email').focus();
      return;
    }

    setLoading(true);

    // Small delay for UX
    setTimeout(() => {
      try {
        // Attempt to create user via storage layer
        const result = DB.createUser({
          fullName: data.fullName,
          username: data.username,
          email: data.email,
          password: data.password
        });

        if (result.success) {
          showMessage(messageBox, 'Account created successfully! Redirecting to login...', 'success');

          // Redirect after delay
          setTimeout(() => {
            window.location.href = 'login.html';
          }, 1500);
        } else {
          showMessage(messageBox, result.error || 'Registration failed. Please try again.', 'error');
          setLoading(false);
        }
      } catch (err) {
        console.error('Registration error:', err);
        showMessage(messageBox, 'An unexpected error occurred. Please try again.', 'error');
        setLoading(false);
      }
    }, 300);
  }

  // ==================== Initialization ====================
  document.addEventListener('DOMContentLoaded', function() {
    // Focus first field
    document.getElementById('fullName').focus();

    // Check if already logged in
    const currentUser = DB.currentUser();
    if (currentUser) {
      window.location.href = 'planner.html';
    }
  });

})();