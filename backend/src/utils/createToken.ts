import jwt from 'jsonwebtoken';
import { JwtPayLoad } from '../types/auth.types';
import { AppError } from './AppError';

export const handleCreateRefreshToken = (payload : JwtPayLoad) => {
    const refreshKey = process.env?.REFRESH_KEY;

    if(!refreshKey){
        throw new AppError('Refresh Key is missing !' , 500)
    }

    return jwt.sign(payload , refreshKey , {
        expiresIn : '7d'
    })
}

export const handleCreateAccessToken = (payload : JwtPayLoad) => {
    const accessKey = process.env.ACCESS_KEY;

    if(!accessKey){
        throw new AppError("Access key is missing !" , 500)
    }

    return jwt.sign(payload , accessKey , {
        expiresIn : '15m'
    })
}