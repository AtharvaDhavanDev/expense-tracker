import { pool } from "../config/pg";
import { User, UserInput, UserInputOauth } from "../types/auth.types";

export const FindUserByEmail = async(email : string) => {
    const query = `
    SELECT * FROM users
    WHERE email = $1
    `;
    
    const result = await pool.query(query , [email]);

    return result.rows[0];
}

export const CreateNewUser = async(data : UserInput) => {
    const query = `
    INSERT INTO users(name, email, password)
    VALUES($1, $2, $3)
    RETURNING *
    `;

    const values = [
        data.name,
        data.email,
        data.password
    ]

    const result = await pool.query(query , values);

    return result.rows[0];
}

export const UpdateRefreshTokenByEmail = async(email : string , refreshToken : string) => {
    const query = `
    UPDATE users
    SET refresh_token = $1
    WHERE email = $2
    `;

    const values = [
        refreshToken,
        email
    ]

    const result = await pool.query(query , values);

    return result.rowCount;
}

export const UpdateRefreshTokenToNull = async(refreshToken : string) => {
    const query = `
    UPDATE users
    SET refresh_token = NULL
    WHERE refresh_token = $1
    `;

    const result = await pool.query(query , [refreshToken]);

    return result.rowCount;
}

export const UpdateGoogleIdByUserId = async(googleId : string, userId : string) => {
    const query = `
    UPDATE users
    SET google_id = $1
    WHERE user_id = $2
    RETURNING *
    `;

    const values = [
        googleId,
        userId
    ]

    const result = await pool.query(query , values);

    return result.rows[0];
}

export const CreateNewUserByOauth = async(paylaod : UserInputOauth) => {
    const query = `
    INSERT INTO users(google_id, name, email)
    VALUES($1, $2, $3)
    RETURNING *
    `;

    const values = [
        paylaod.google_id,
        paylaod.name,
        paylaod.email
    ];

    const result = await pool.query(query , values);

    return result.rows[0];
}