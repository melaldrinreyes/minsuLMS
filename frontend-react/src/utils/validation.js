/**
 * Reusable validation functions
 */

export const isRequired = (value, fieldName = 'Field') => {
  if (!value || (typeof value === 'string' && !value.trim())) {
    return `${fieldName} is required`;
  }
  return '';
};

export const isEmail = (value) => {
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  if (value && !emailRegex.test(value)) {
    return 'Invalid email format';
  }
  return '';
};

export const minLength = (value, min, fieldName = 'Field') => {
  if (value && value.length < min) {
    return `${fieldName} must be at least ${min} characters`;
  }
  return '';
};

export const maxLength = (value, max, fieldName = 'Field') => {
  if (value && value.length > max) {
    return `${fieldName} must not exceed ${max} characters`;
  }
  return '';
};

export const isNumber = (value, fieldName = 'Field') => {
  if (value && isNaN(value)) {
    return `${fieldName} must be a number`;
  }
  return '';
};

export const minValue = (value, min, fieldName = 'Field') => {
  if (value !== '' && value !== null && value !== undefined && Number(value) < min) {
    return `${fieldName} must be at least ${min}`;
  }
  return '';
};

export const maxValue = (value, max, fieldName = 'Field') => {
  if (value !== '' && value !== null && value !== undefined && Number(value) > max) {
    return `${fieldName} must not exceed ${max}`;
  }
  return '';
};

export const matchField = (value, matchValue, fieldName = 'Field') => {
  if (value !== matchValue) {
    return `${fieldName} does not match`;
  }
  return '';
};

/**
 * Compose multiple validators
 * @param  {...Function} validators - Array of validator functions
 * @returns {Function} - Combined validator function
 */
export const composeValidators = (...validators) => (value, allValues, fieldName) => {
  for (const validator of validators) {
    const error = validator(value, allValues, fieldName);
    if (error) return error;
  }
  return '';
};

/**
 * Validate object with validation rules
 * @param {Object} values - Form values
 * @param {Object} rules - Validation rules
 * @returns {Object} - Errors object
 */
export const validateForm = (values, rules) => {
  const errors = {};
  
  Object.keys(rules).forEach(field => {
    const value = values[field];
    const validators = Array.isArray(rules[field]) ? rules[field] : [rules[field]];
    
    for (const validator of validators) {
      const error = validator(value, values, field);
      if (error) {
        errors[field] = error;
        break; // Stop at first error
      }
    }
  });
  
  return errors;
};
