import { Request, Response, NextFunction } from "express";
import { AppError } from "../utils/AppError";

export const handleGlobalError = (
    err : Error,
    req : Request,
    res : Response,
    next : NextFunction
) => {
    let statusCode = 500;
    let message = 'Internal Server Error'

    if(err instanceof AppError){
        statusCode = err.statusCode;
        message = err.message;
    }

    res.status(statusCode || 500).json({
        success : false,
        message
    })
}