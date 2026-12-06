const asyncWrapper = require('../middleware/asyncWrapper');
const User = require ('../models/user.model');
const bcrypt = require ('bcrypt')
const appError = require ("../utils/appError")
const httpStatusText = require ('../utils/httpStatusText')
const generateJWT = require ("../utils/generateJWT")
const validator = require('validator');
// Never send the password hash back to the client.
const toPublicUser = (user) => ({
    id: user._id,
    firstName: user.firstName,
    secondName: user.secondName,
    email: user.email,
    role: user.role,
    token: user.token
});

const PASSMESSAGE = "the password must be at least 8 characters, with 1 lowercase, 1 uppercase, 1 number, and 1 symbol"

const register =asyncWrapper(
     async(req,res,next) =>{
        // Role is never taken from the request body: every new account is a USER.
        // Admins are promoted directly in the database.
        const { firstName, secondName, email, password } = req.body;

        if (!password || !validator.isStrongPassword(password)) {
            return next(appError.create(PASSMESSAGE, 400, httpStatusText.FAIL));
        }
        
        const hashedPassword = await bcrypt.hash (password,10 ) ;
        const newUser = new User ({
            firstName ,
             secondName ,
             email , 
             password : hashedPassword }) ; 

          const token = await generateJWT({ email: newUser.email, id: newUser._id, role :newUser.role })
          newUser.token = token ;

         await newUser.save();
        res.status(201).json({ status: httpStatusText.SUCCESS, data: toPublicUser(newUser) });
     }
)
const login = asyncWrapper(
    async(req,res,next)=>{
        const {email ,password} = req.body ; 
        if (!email || !password){
            return next(appError.create("email and password are requried" , 400 , httpStatusText.FAIL));
        }
        
        const user = await User.findOne({email: email})
        // Same message for unknown email and wrong password, so the API doesn't reveal which emails exist.
        const matchedPassword = user && await bcrypt.compare(password, user.password);
        if (!matchedPassword) {
            return next(appError.create("invalid email or password", 401, httpStatusText.FAIL));
        }

        const token =await generateJWT({ email: user.email, id: user._id, role  : user.role })
        user.token = token ;
          
        await user.save() 
          
        res.status(200).json({ status: httpStatusText.SUCCESS, data: toPublicUser(user) });
    }
)



module.exports  = {
    register,
    login
}