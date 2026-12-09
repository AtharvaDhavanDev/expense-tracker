import joi from 'joi';

export const signupJOI = joi.object({
    name : joi.string().min(3).max(22).required(),
    email : joi.string().email().lowercase().required(),
    password : joi.string().min(6).max(22)
})

export const loginJOI = joi.object({
    email : joi.string().email().lowercase().required(),
    password : joi.string().min(6).max(22)
})