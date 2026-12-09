
export interface User{
    user_id : string | null,
    name : string,
    email : string,
    password : string | null,
    google_id : string | null,
    refresh_token : string | null,
    created_at : string | null,
    updated_at : string | null
}

export interface UserInput{
    name : string,
    email : string,
    password : string
}

export interface JwtPayLoad{
    user_id : string,
    name : string,
    email : string
}

export interface UserInputOauth{
    google_id : string,
    name : string,
    email : string
}

declare global{
    namespace Express{
        interface Request{
            user? : JwtPayLoad
        }
    }
}