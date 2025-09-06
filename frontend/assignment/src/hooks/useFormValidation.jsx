import { useState, useCallback, useMemo } from 'react';
import { validateForm, validateField } from '../utils/validation';

/**
 * Enhanced form validation hook with real-time validation,
 * debouncing, and comprehensive error handling
 */
export const useFormValidation = (initialData = {}, schema = {}, options = {}) => {
  const {
    validateOnChange = true,
    validateOnBlur = true,
    debounceMs = 300
  } = options;

  const [data, setData] = useState(initialData);
  const [errors, setErrors] = useState({});
  const [touched, setTouched] = useState({});
  const [isValidating, setIsValidating] = useState(false);
  const [submitAttempted, setSubmitAttempted] = useState(false);

  // Validate a single field
  const validateSingleField = useCallback((fieldName, value) => {
    const fieldSchema = schema[fieldName];
    if (!fieldSchema) return null;

    const error = validateField(value, fieldSchema);
    
    setErrors(prev => ({
      ...prev,
      [fieldName]: error
    }));

    return error;
  }, [schema]);

  // Debounced validation function
  const debouncedValidation = useMemo(() => {
    let timeoutId;
    return (fieldName, value) => {
      clearTimeout(timeoutId);
      timeoutId = setTimeout(() => {
        validateSingleField(fieldName, value);
      }, debounceMs);
    };
  }, [debounceMs, validateSingleField]);

  // Validate entire form
  const validateAll = useCallback(() => {
    setIsValidating(true);
    
    const validation = validateForm(data, schema);
    setErrors(validation.errors);
    
    setIsValidating(false);
    return validation.isValid;
  }, [data, schema]);

  // Handle field value change
  const handleChange = useCallback((fieldName, value) => {
    setData(prev => ({
      ...prev,
      [fieldName]: value
    }));

    // Clear error when user starts typing
    if (errors[fieldName]) {
      setErrors(prev => ({
        ...prev,
        [fieldName]: null
      }));
    }

    // Real-time validation with debouncing
    if (validateOnChange && touched[fieldName]) {
      debouncedValidation(fieldName, value);
    }
  }, [errors, touched, validateOnChange, debouncedValidation]);

  // Handle field blur
  const handleBlur = useCallback((fieldName) => {
    setTouched(prev => ({
      ...prev,
      [fieldName]: true
    }));

    if (validateOnBlur) {
      validateSingleField(fieldName, data[fieldName]);
    }
  }, [data, validateOnBlur, validateSingleField]);

  // Handle field focus
  const handleFocus = useCallback((fieldName) => {
    if (submitAttempted && errors[fieldName]) {
      setErrors(prev => ({
        ...prev,
        [fieldName]: null
      }));
    }
  }, [errors, submitAttempted]);

  // Handle form submission
  const handleSubmit = useCallback((onSubmit) => {
    return async (e) => {
      if (e) {
        e.preventDefault();
      }

      setSubmitAttempted(true);
      setIsValidating(true);

      // Mark all fields as touched
      const allTouched = Object.keys(schema).reduce((acc, key) => {
        acc[key] = true;
        return acc;
      }, {});
      setTouched(allTouched);

      // Validate all fields
      const isValid = validateAll();
      
      if (isValid && onSubmit) {
        try {
          await onSubmit(data);
        } catch (error) {
          console.error('Form submission error:', error);
          
          // Handle server validation errors
          if (error.response?.data?.details) {
            const serverErrors = {};
            error.response.data.details.forEach(({ field, message }) => {
              serverErrors[field] = message;
            });
            setErrors(prev => ({ ...prev, ...serverErrors }));
          }
        }
      }
      
      setIsValidating(false);
      return isValid;
    };
  }, [data, schema, validateAll]);

  // Reset form
  const reset = useCallback(() => {
    setData(initialData);
    setErrors({});
    setTouched({});
    setSubmitAttempted(false);
    setIsValidating(false);
  }, [initialData]);

  // Get field props for easy integration
  const getFieldProps = useCallback((fieldName) => ({
    value: data[fieldName] || '',
    onChange: (e) => {
      const value = e.target ? e.target.value : e;
      handleChange(fieldName, value);
    },
    onBlur: () => handleBlur(fieldName),
    onFocus: () => handleFocus(fieldName),
    error: touched[fieldName] ? errors[fieldName] : null,
    hasError: !!(touched[fieldName] && errors[fieldName])
  }), [data, errors, touched, handleChange, handleBlur, handleFocus]);

  // Set field value programmatically
  const setFieldValue = useCallback((fieldName, value) => {
    handleChange(fieldName, value);
  }, [handleChange]);

  // Set field error programmatically
  const setFieldError = useCallback((fieldName, error) => {
    setErrors(prev => ({
      ...prev,
      [fieldName]: error
    }));
    setTouched(prev => ({
      ...prev,
      [fieldName]: true
    }));
  }, []);

  // Check if form is valid
  const isValid = useMemo(() => {
    return Object.keys(errors).length === 0 || 
           Object.values(errors).every(error => !error);
  }, [errors]);

  // Check if form has been modified
  const isDirty = useMemo(() => {
    return JSON.stringify(data) !== JSON.stringify(initialData);
  }, [data, initialData]);

  // Get first error message
  const firstError = useMemo(() => {
    const errorEntries = Object.entries(errors);
    const firstErrorEntry = errorEntries.find(([, error]) => error);
    return firstErrorEntry ? firstErrorEntry[1] : null;
  }, [errors]);

  return {
    // Data
    data,
    errors,
    touched,
    
    // Status
    isValid,
    isDirty,
    isValidating,
    submitAttempted,
    firstError,
    
    // Methods
    handleChange,
    handleBlur,
    handleFocus,
    handleSubmit,
    validateAll,
    validateSingleField,
    reset,
    
    // Utilities
    getFieldProps,
    setFieldValue,
    setFieldError,
    setData
  };
};

export default useFormValidation;
