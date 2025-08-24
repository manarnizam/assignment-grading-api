import Joi from 'joi';

export const loginSchema = Joi.object({
  email: Joi.string().email().required().messages({
    'string.email': 'Please provide a valid email address',
    'any.required': 'Email is required'
  }),
  password: Joi.string().min(6).required().messages({
    'string.min': 'Password must be at least 6 characters long',
    'any.required': 'Password is required'
  })
});

export const createAssignmentSchema = Joi.object({
  title: Joi.string().min(3).max(200).required().messages({
    'string.min': 'Assignment title must be at least 3 characters long',
    'string.max': 'Assignment title cannot exceed 200 characters',
    'any.required': 'Assignment title is required'
  }),
  description: Joi.string().max(2000).optional().messages({
    'string.max': 'Assignment description cannot exceed 2000 characters'
  }),
  dueDate: Joi.date().iso().greater('now').optional().messages({
    'date.greater': 'Due date must be in the future',
    'date.iso': 'Due date must be a valid ISO date'
  })
});

export const createSubmissionSchema = Joi.object({
  assignmentId: Joi.string().required().messages({
    'any.required': 'Assignment ID is required'
  }),
  text: Joi.string().max(10000).optional().messages({
    'string.max': 'Submission text cannot exceed 10000 characters'
  })
}).custom((value, helpers) => {
  if (!value.text && !helpers.state.ancestors[0].file) {
    return helpers.error('custom.missingContent');
  }
  return value;
}).messages({
  'custom.missingContent': 'Either text content or file upload is required'
});

export const gradeSubmissionSchema = Joi.object({
  grade: Joi.number().integer().min(0).max(100).required().messages({
    'number.min': 'Grade must be at least 0',
    'number.max': 'Grade cannot exceed 100',
    'number.integer': 'Grade must be a whole number',
    'any.required': 'Grade is required'
  }),
  feedback: Joi.string().max(2000).optional().messages({
    'string.max': 'Feedback cannot exceed 2000 characters'
  })
});

export const idParamSchema = Joi.object({
  id: Joi.string().required().messages({
    'any.required': 'ID parameter is required'
  })
});

export const validateBody = (schema: Joi.ObjectSchema) => {
  return (req: any, res: any, next: any) => {
    const { error, value } = schema.validate(req.body, { 
      abortEarly: false,
      stripUnknown: true 
    });
    
    if (error) {
      const errors = error.details.map(detail => ({
        field: detail.path.join('.'),
        message: detail.message
      }));
      
      return res.status(400).json({
        error: 'Validation failed',
        details: errors
      });
    }
    
    req.body = value;
    next();
  };
};

export const validateParams = (schema: Joi.ObjectSchema) => {
  return (req: any, res: any, next: any) => {
    const { error, value } = schema.validate(req.params);
    
    if (error) {
      return res.status(400).json({
        error: 'Invalid parameters',
        details: error.details.map(detail => detail.message)
      });
    }
    
    req.params = value;
    next();
  };
}; 