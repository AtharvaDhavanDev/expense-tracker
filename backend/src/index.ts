import dotenv from 'dotenv';
dotenv.config();

import express from 'express';
const app = express();
const port = process.env.PORT || 9988;
import cookieParser from 'cookie-parser';
import { pool } from './config/pg';
import authRoute from './routes/auth.routes'
import { handleGlobalError } from './middlewares/globalErrorHandler';

//DB connection;
const connectDB = async() => {
    try{
        await pool.connect();
        console.log("PG connected ✅")
    }catch(err){
        console.log(err);
        process.exit(1);
    }
}
connectDB();

//middlewares
app.use(express.json());
app.use(cookieParser())

app.use('/v1/api/auth' , authRoute)
app.use(handleGlobalError);

app.listen(port , () => {
    console.log(`Server is running on PORT : ${port}`)
})