import {Request, Response, NextFunction} from 'express';
import jwt from 'jsonwebtoken';
import { AppError } from '../utils/AppError';
import { JwtPayLoad, User } from '../types/auth.types';
import { FindUserByEmail } from '../services/auth.services';

export const checkAuth = async(req : Request, res : Response, next : NextFunction) => {
    const accessToken = req.cookies?.accessToken;
    const accessKey = process.env?.ACCESS_KEY;

    if(!accessToken){
        throw new AppError(
            "Access token is missing !",
            401
        )
    };

    if(!accessKey){
        throw new AppError(
            "Access key is missing !",
            500
        )
    }

    let decoded;
    try{
        decoded = jwt.verify(accessToken , accessKey) as JwtPayLoad;
    }catch(err){
        throw new AppError("Expired or invalid access token" , 401);
    }

    const result : User = await FindUserByEmail(decoded.email);

    if(!result){
        throw new AppError(
            "Invalid Access token",
            401
        )
    }

    req.user = {
        user_id : result.user_id as string,
        name : result.name,
        email : result.email
    }

    return next()
}