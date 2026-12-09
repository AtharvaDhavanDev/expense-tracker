import { asyncHandler } from "../middlewares/asynHandler"
import {Request , Response , NextFunction} from 'express';
import { loginJOI, signupJOI } from "../validators/auth.validate";
import { AppError } from "../utils/AppError";
import { CreateNewUser, CreateNewUserByOauth, FindUserByEmail, UpdateGoogleIdByUserId, UpdateRefreshTokenByEmail, UpdateRefreshTokenToNull } from "../services/auth.services";
import bcrypt from 'bcrypt';
import { JwtPayLoad, User } from "../types/auth.types";
import {handleCreateAccessToken, handleCreateRefreshToken } from "../utils/createToken";
import { clearAuthCookies, setAuthCookies } from "../utils/setAuthCookies";
import jwt from 'jsonwebtoken';
import { client } from "../config/oAuth";

export const handleSignup = asyncHandler(async(req : Request , res : Response) => {
    const {error , value} = signupJOI.validate(req.body , {
        abortEarly : false
    });

    if(error){
        throw new AppError(
            error.details.map((err) => err.message).join(", "),
            400
        )
    }

    const {name, email, password} = value;

    //Find if user already exist or not;
    const user = await FindUserByEmail(email);

    if(user){
        throw new AppError("User already exist with this email !" , 409)
    }

    const hashedPass = await bcrypt.hash(password , 12);

    const newUser : User = await CreateNewUser({
        name,
        email,
        password : hashedPass
    })

    const payload : JwtPayLoad = {
        user_id : newUser.user_id as string,
        name,
        email
    }

    const accessToken = handleCreateAccessToken(payload);
    const refreshToken = handleCreateRefreshToken(payload);

    const updateRefreshToken = await UpdateRefreshTokenByEmail(newUser.email , refreshToken)

    if(updateRefreshToken!= 1){
        throw new AppError(
            "Something went wrong : Refresh token failed to update !",
            500
        )
    }

    await setAuthCookies(refreshToken, accessToken, res)

    return res.status(201).json({
        success : true,
        message : "User SignedIn ✅",
        payload : payload
    })
})

export const handleLogin = asyncHandler(async(req : Request , res : Response) => {
    const {error , value} = loginJOI.validate(req.body , {
        abortEarly : false
    })

    if(error){
        throw new AppError(
            error.details.map((err) => err.message).join(", "),
            400
        )
    }

    const {email , password} = value;

    const user : User = await FindUserByEmail(email);

    if(!user){
        throw new AppError(
            "Invalid Credentials 🚫",
            401
        )
    }

    const pass = await bcrypt.compare(password , user.password as string);

    if(!pass){
        throw new AppError(
            "Invalid Credentials 🚫",
            401
        )
    }

    const payload : JwtPayLoad = {
        user_id : user.user_id as string,
        name : user.name,
        email
    }

    const accessToken = handleCreateAccessToken(payload);
    const refreshToken = handleCreateRefreshToken(payload);

    const updateRefreshToken = await UpdateRefreshTokenByEmail(email , refreshToken)

    if(!updateRefreshToken){
        throw new AppError(
            "Refresh Token failed to udpate !",
            500
        )
    }

    await setAuthCookies(refreshToken , accessToken , res)

    return res.status(200).json({
        success : true,
        payload : payload
    })
})

export const handleLogout = asyncHandler(async(req : Request , res : Response) => {
    const refreshToken = req.cookies?.refreshToken;

    if(!refreshToken){
        await clearAuthCookies(res);

        return res.status(200).json({
            success : true,
            message : "User logged out ✅"
        })
    }

    const refreshTokenNull = await UpdateRefreshTokenToNull(refreshToken);

    if(refreshTokenNull != 1){
        throw new AppError(
            "Refresh token failed to update !",
            500
        )
    }

    await clearAuthCookies(res);

    return res.status(200).json({
        success : true,
        message : "User logged out ✅"
    })
})

export const handleRefreshToken = asyncHandler(async(req : Request , res : Response) => {
    const refreshToken = req.cookies?.refreshToken;
    const refreshKey = process.env.REFRESH_KEY; 

    if(!refreshToken){
        throw new AppError(
            "Refresh Token is missing !",
            401
        );
    }

    if(!refreshKey){
        throw new AppError(
            "Refresh Key is missing !",
            500
        )
    };

    let decoded;

    try{
        decoded = jwt.verify(refreshToken , refreshKey) as JwtPayLoad;
    }
    catch(err){
        throw new AppError("Expired or invalid refresh token." , 401)
    }

    const user : User = await FindUserByEmail(decoded.email);

    if(!user){
        throw new AppError(
            "Invalid refresh token !",
            401
        )
    }

    if(user.refresh_token != refreshToken){
        await clearAuthCookies(res);
        await UpdateRefreshTokenToNull(refreshToken);

        throw new AppError(
            "Token reuse detected - please login again !",
            403
        )
    }

    const payload : JwtPayLoad = {
        user_id : user.user_id as string,
        name : user.name,
        email : user.email
    };

    const newAccessToken =  handleCreateAccessToken(payload);
    const newRefreshToken = handleCreateRefreshToken(payload);

    const updateRefreshTooken = await UpdateRefreshTokenByEmail(user.email , newRefreshToken);

    if(updateRefreshTooken != 1){
        throw new AppError(
            "Refresh token failed to updated !",
            500
        )
    }

    await setAuthCookies(newRefreshToken , newAccessToken, res);

    return res.status(200).json({
        success : true,
        message : "Token refreshed 🔁"
    })
})

export const handleCheckAuth = asyncHandler(async(req : Request, res : Response, next : NextFunction) => {
    let user;
    try{
        user = req.user;
    }
    catch(err){
        // console.log(err);
        throw new AppError(
            "Tokens are missing 🚫",
            401
        )
    }

    return res.status(200).json({
        success : true,
        user : user
    })
})

export const handleGoogleLogin = asyncHandler(async(req : Request , res : Response) => {
    const redirectUrl = `https://accounts.google.com/o/oauth2/v2/auth?client_id=${process.env.GOOGLE_CLIENT_ID}&redirect_uri=${process.env.GOOGLE_REDIRECT_URI}&response_type=code&scope=openid%20email%20profile&access_type=offline&prompt=consent`;

    res.redirect(redirectUrl);
})

export const handleGoogleCallBack = asyncHandler(async(req : Request , res : Response) => {
    //1.Get code from the google.
    const code = req.query?.code as string;

    if(!code){
        throw new AppError(
            "Authentication failed. No authorization code was received from Google. Please try signing in again.",
            400
        )
    }

    //2.Exchange code for tokens;
    const {tokens} = await client.getToken(code);
    client.setCredentials(tokens);

    //3.Verify tokens;
    const ticket = await client.verifyIdToken({
        idToken : tokens.id_token as string,
        audience : process.env.GOOGLE_CLIENT_ID
    })

    //4.Get payload;
    const payload = ticket.getPayload();

    if(!payload){
        throw new AppError(
            "Invalid google token",
            400
        )
    };

    const {sub : googleId, name, email} = payload;

    const user = await FindUserByEmail(email as string);

    let userid : string; //We need this to create payload for cookies;

    if(user){
        const existingUser : User = user;

        if(existingUser.google_id && existingUser.google_id !== googleId){
            throw new AppError(
                "This email is already linked to another google account !",
                409
            )
        }

        if(!existingUser.google_id){
            await UpdateGoogleIdByUserId(googleId , existingUser.user_id as string);
        }

        userid = existingUser.user_id as string;
    }else{
        const newUser : User = await CreateNewUserByOauth({
            google_id : googleId,
            name : name as string,
            email : email as string
        })

        userid = newUser.user_id as string;
    };

    const cookiePayload : JwtPayLoad = {
        user_id : userid,
        name : name as string,
        email : email as string
    }

    const accessToken = handleCreateAccessToken(cookiePayload);
    const refreshToken = handleCreateRefreshToken(cookiePayload);

    const updateRefreshToken = await UpdateRefreshTokenByEmail(email as string, refreshToken);

    if(updateRefreshToken != 1){
        throw new AppError(
            "Failed to update refresh token !",
            500
        )
    };

    await setAuthCookies(refreshToken, accessToken, res);

    const client_url = process.env.CLIENT_URL;

    if(!client_url){
        throw new AppError(
            "CLient URL is missing !",
            500
        )
    }

    return res.redirect(client_url);
})