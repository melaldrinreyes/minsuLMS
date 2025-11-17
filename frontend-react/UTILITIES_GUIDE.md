# Reusable Components and Utilities Guide

## 1. Modal Component

### Basic Usage
```jsx
import Modal from '../components/Modal';

function MyComponent() {
  const [isOpen, setIsOpen] = useState(false);

  return (
    <>
      <button onClick={() => setIsOpen(true)}>Open Modal</button>
      
      <Modal
        isOpen={isOpen}
        onClose={() => setIsOpen(false)}
        title="My Modal Title"
        size="medium" // small, medium, large, xlarge
      >
        <p>Modal content goes here</p>
      </Modal>
    </>
  );
}
```

## 2. Form Hook (useForm)

### Basic Usage
```jsx
import { useForm } from '../hooks/useForm';
import { toast } from '../utils/toast';

function MyForm() {
  const { values, errors, isSubmitting, handleChange, handleSubmit } = useForm(
    { name: '', email: '' }, // Initial values
    async (values) => {
      // Submit logic
      await apiPost('/users', values);
      toast.success('User created!');
    }
  );

  return (
    <form onSubmit={handleSubmit}>
      <input
        name="name"
        value={values.name}
        onChange={handleChange}
      />
      {errors.name && <span>{errors.name}</span>}
      
      <button type="submit" disabled={isSubmitting}>
        {isSubmitting ? 'Saving...' : 'Save'}
      </button>
    </form>
  );
}
```

### With Validation
```jsx
import { useForm } from '../hooks/useForm';
import { isRequired, isEmail, minLength } from '../utils/validation';

function MyForm() {
  const validate = (values) => {
    const errors = {};
    
    const nameError = isRequired(values.name, 'Name') || minLength(values.name, 3, 'Name');
    if (nameError) errors.name = nameError;
    
    const emailError = isRequired(values.email, 'Email') || isEmail(values.email);
    if (emailError) errors.email = emailError;
    
    return errors;
  };

  const { values, errors, handleChange, handleSubmit } = useForm(
    { name: '', email: '' },
    async (values) => {
      await apiPost('/users', values);
    },
    validate // Pass validation function
  );

  return (
    <form onSubmit={handleSubmit}>
      <input name="name" value={values.name} onChange={handleChange} />
      {errors.name && <span className="error">{errors.name}</span>}
      
      <input name="email" value={values.email} onChange={handleChange} />
      {errors.email && <span className="error">{errors.email}</span>}
      
      <button type="submit">Submit</button>
    </form>
  );
}
```

## 3. API Utils

### Basic API Calls
```jsx
import { apiGet, apiPost, apiPut, apiDelete } from '../utils/api';

// GET request
const courses = await apiGet('/courses');

// POST request
const newCourse = await apiPost('/courses', { title: 'New Course' });

// PUT request
const updated = await apiPut('/courses/1', { title: 'Updated' });

// DELETE request
await apiDelete('/courses/1');
```

### File Upload
```jsx
import { apiUpload } from '../utils/api';

const handleFileUpload = async (file) => {
  const result = await apiUpload(
    '/upload',
    file,
    { description: 'My file' }, // Additional data
    (progress) => {
      console.log(`Upload progress: ${progress}%`);
    }
  );
};
```

### Error Handling
```jsx
import { apiPost, handleApiError } from '../utils/api';
import { toast } from '../utils/toast';

try {
  await apiPost('/courses', courseData);
  toast.success('Course created!');
} catch (error) {
  const message = handleApiError(error, 'Failed to create course');
  toast.error(message);
}
```

## 4. Toast Notifications

### Basic Usage
```jsx
import { toast } from '../utils/toast';

// Show success toast
toast.success('Operation successful!');

// Show error toast
toast.error('Something went wrong!');

// Show warning toast
toast.warning('Please be careful!');

// Show info toast
toast.info('Here is some information');

// Custom duration (default 3000ms)
toast.success('Will disappear in 5 seconds', 5000);

// Permanent toast (duration = 0)
toast.info('Click me to close', 0);
```

## 5. Validation Utils

### Individual Validators
```jsx
import { isRequired, isEmail, minLength, maxLength, minValue, maxValue } from '../utils/validation';

const errors = {};

const nameError = isRequired(name, 'Name') || minLength(name, 3, 'Name');
if (nameError) errors.name = nameError;

const emailError = isRequired(email, 'Email') || isEmail(email);
if (emailError) errors.email = emailError;

const ageError = minValue(age, 18, 'Age') || maxValue(age, 100, 'Age');
if (ageError) errors.age = ageError;
```

### Compose Validators
```jsx
import { composeValidators, isRequired, minLength, maxLength } from '../utils/validation';

const validateUsername = composeValidators(
  (value) => isRequired(value, 'Username'),
  (value) => minLength(value, 3, 'Username'),
  (value) => maxLength(value, 20, 'Username')
);

const error = validateUsername(username);
if (error) console.log(error);
```

### Form Validation
```jsx
import { validateForm, isRequired, isEmail, minLength } from '../utils/validation';

const rules = {
  name: (value) => isRequired(value, 'Name') || minLength(value, 3, 'Name'),
  email: (value) => isRequired(value, 'Email') || isEmail(value),
  age: (value) => isRequired(value, 'Age') || minValue(value, 18, 'Age'),
};

const errors = validateForm(formValues, rules);
if (Object.keys(errors).length > 0) {
  console.log('Validation errors:', errors);
}
```

## 6. Complete Example: Create Course Form

```jsx
import { useState } from 'react';
import Modal from '../components/Modal';
import { useForm } from '../hooks/useForm';
import { isRequired, minLength } from '../utils/validation';
import { apiPost } from '../utils/api';
import { toast } from '../utils/toast';

function CreateCourseForm() {
  const [showModal, setShowModal] = useState(false);

  const validate = (values) => {
    const errors = {};
    
    const titleError = isRequired(values.title, 'Title') || minLength(values.title, 3, 'Title');
    if (titleError) errors.title = titleError;
    
    const descError = isRequired(values.description, 'Description');
    if (descError) errors.description = descError;
    
    return errors;
  };

  const { values, errors, isSubmitting, handleChange, handleSubmit, reset } = useForm(
    { title: '', description: '' },
    async (values) => {
      try {
        await apiPost('/courses', values);
        toast.success('Course created successfully!');
        setShowModal(false);
        reset();
      } catch (error) {
        toast.error('Failed to create course');
      }
    },
    validate
  );

  return (
    <>
      <button onClick={() => setShowModal(true)}>Create Course</button>
      
      <Modal
        isOpen={showModal}
        onClose={() => setShowModal(false)}
        title="Create New Course"
        size="medium"
      >
        <form onSubmit={handleSubmit}>
          <div>
            <label>Title</label>
            <input
              name="title"
              value={values.title}
              onChange={handleChange}
            />
            {errors.title && <span className="error">{errors.title}</span>}
          </div>
          
          <div>
            <label>Description</label>
            <textarea
              name="description"
              value={values.description}
              onChange={handleChange}
            />
            {errors.description && <span className="error">{errors.description}</span>}
          </div>
          
          <button type="submit" disabled={isSubmitting}>
            {isSubmitting ? 'Creating...' : 'Create Course'}
          </button>
        </form>
      </Modal>
    </>
  );
}

export default CreateCourseForm;
```

## Summary

All utilities are designed to work together:
- **Modal**: Consistent modal UI across app
- **useForm**: Handle form state and submission
- **Validation**: Reusable validation functions
- **API**: Centralized API calls with error handling
- **Toast**: User-friendly notifications

This eliminates repetitive code and ensures consistency across the entire application.
