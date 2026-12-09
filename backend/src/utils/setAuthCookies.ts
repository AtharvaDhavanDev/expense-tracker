import {Response} from 'express';

export const setAuthCookies = async(refreshToken : string , accessToken : string, res : Response) => {
    const cookieOptions = {
        httpOnly : true,
        sameSite : "lax" as const,
        secure : false
    };

    res.cookie("accessToken" , accessToken , {
        ...cookieOptions,
        maxAge : 15 * 60 * 1000
    })

    res.cookie("refreshToken" , refreshToken , {
        ...cookieOptions,
        maxAge : 7 * 24 * 60 * 60 * 1000
    })
}

export const clearAuthCookies = async(res : Response) => {
    res.clearCookie("accessToken");
    res.clearCookie("refreshToken")
}