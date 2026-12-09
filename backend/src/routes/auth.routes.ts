import express from 'express';
import { 
    handleCheckAuth,
    handleGoogleCallBack,
    handleGoogleLogin,
    handleLogin, handleLogout,
    handleRefreshToken,
    handleSignup
} from '../controllers/auth.contro';
import { checkAuth } from '../middlewares/checkAuth';
const route = express.Router();

route.post('/signup' , handleSignup);

route.post('/login' ,  handleLogin);

route.post('/logout' , handleLogout);

route.get('/refresh' , handleRefreshToken);

route.get('/checkAuth' , checkAuth , handleCheckAuth)

//Oauth

route.get('/google' , handleGoogleLogin);
route.get('/google/callback' , handleGoogleCallBack);

export default route;