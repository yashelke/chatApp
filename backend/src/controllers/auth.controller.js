import cloudinary from "../lib/cloudinary.js";
import { generateToken } from "../lib/utils.js";
import  User  from "../models/user.model.js";
import bcrypt from "bcryptjs";

export const signup = async (req, res) => {
  const { fullName, email, password } = req.body;
  try {

    if(!fullName || !email || !password){
        return res.status(400).json({   
            message:"Please provide all the required fields.",
        });
    }

    if (password.length < 6) {
      return res.status(400).json({
        message: "Password must be at least 6 characters long.",
      });
    }

    // first check if the user already exists

    const user = await User.findOne({
      email,
    });

    if (user)
      return res.status(400).json({
        message: "User with this email already exists.",
      });

    // hash passwords
    // gensalt means generate salt
    const salt = await bcrypt.genSalt(10);

    const hashedPassword = await bcrypt.hash(password, salt);

    const newUser = new User({
      fullName,
      email,
      password: hashedPassword,
    });

    if (newUser) {
      // generate jwt token

      generateToken(newUser._id, res);

      // save user to database
      await newUser.save();

      res.status(201).json({
        _id: newUser._id,
        fullName: newUser.fullName,
        email: newUser.email,
        profilePic: newUser.profilePic,

      })
    } else {
      return res.status(400).json({
        message: "Invalid User Data.",
      });
      
    }
  } 
  catch (error) {
    console.log("Error in signup controller:", error);
    res.status(500).json({
      message: "Internal Server Error.",
    });
  }
};





export const login = async (req, res) => {

    const {email , password} = req.body;
    try{
        const user = await User.findOne({email});

        // if user is not found then return error message.or loggin in before signing up.
        if(!user)
        {
            return res.status(404).json({
                message:"User does not exist. Please SignUp first.",
            })
        }

        const isPasswordCorrect = await bcrypt.compare(password, user.password);

        if(!isPasswordCorrect){
            return res.status(400).json({
                message:"Invalid Credentials.",
            });

        }
        generateToken(user._id, res);

        res.status(200).json({
            _id: user._id,
            fullName: user.fullName,
            email: user.email,
            profilePic: user.profilePic,
        });


    }
    catch(error)
    {
        console.log("Error in login controller:", error);
        res.status(500).json({
            message:"Internal Server Error.",
        });

    }

};







export const logout = async (req, res) => {

    // clear all the cookies.

    try{
        res.cookie("jwt", "", {maxAge:0});

        res.status(200).json({
            message:"Logged Out successfully.",
        })

    }
    catch(error)
    {
        console.log("Error in logout controller:", error);
        res.status(500).json({
            message:"Internal Server Error.",
        });
    }
  
};


// users can update their profilePic only after being authenticated via middleware.

export const updateProfile = async(req , res) =>
{
    try{
        const {profilePic} = req.body;

        const userId = req.user._id;

        if(!profilePic){
            return res.status(400).json({
                message:"ProfilePic is required.",
            });
        }

        const uploadResponse = await cloudinary.uploader.upload(profilePic);

        const updatedUser = await User.findByIdAndUpdate(
            userId,
            {
                profilePic: uploadResponse.secure_url,
            },
            {new:true}
        );

        res.status(200).json({
          _id: updatedUser._id,
          fullName: updatedUser.fullName,
          email: updatedUser.email,
          profilePic: updatedUser.profilePic,
          createdAt: updatedUser.createdAt,
          updatedAt: updatedUser.updatedAt,
        });

    }
    catch(error)
    {
        console.log("Error in updateProfile controller:", error);
        res.status(500).json({
            message:"Internal Server Error.",
        });

    }
}

// check if the user is authenticated or not. 


export const checkAuth = async(req , res) =>
{
    try{
        res.status(200).json(req.user);
    }
    catch(error)
    {
        console.log("Error in checkAuth controller:", error);
        res.status(500).json({
            message:"Internal Server Error.",
        });
    }
}


