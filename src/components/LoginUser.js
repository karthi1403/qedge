import React, { use } from "react";
import { useNavigate } from "react-router-dom"; // 1. Import hook
import axios from "axios";
import {useState} from "react";
 import { Toaster } from 'react-hot-toast';// 1. Import the Toaster function
const LoginUser = () => {
  const navigate = useNavigate(); // 2. Initialize hook

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");



// ... inside your component ...

const handleLogin = async (e) => {
    e.preventDefault(); 

    try {
        const response = await axios.post('http://127.0.0.1:5000/auth/login', {
            email, 
            password
        });
        
        console.log(response.data); // For debugging: check the response from your API
        
     
        navigate('/dashboard');

    } catch (error) {
        // 2. Grab the error status and message from your Python API
        const status = error.response?.status;
        const errorMessage = error.response?.data?.message;

        // 3. Check if it's a "User Not Found" scenario
        if (status === 401 || errorMessage === "User not found") {
            // Trigger the Toaster for new users
           
            window.alert("User not found. Please sign up first!"); // Replace with Toaster in production
        } else {
          
        }
        console.error('Error logging in:', error);
    }
};

  return (
    <div className="h-full flex flex-col justify-center items-center px-10">
       
      <h1 className="text-3xl font-bold text-gray-800 text-center mb-6">
        Login
      </h1>

      <form onSubmit={handleLogin} className="w-full max-w-xs space-y-4">
        <input
          type="email"
          placeholder="Email"
          onChange={(e)=>setEmail(e.target.value)}
          required
          className="w-full px-4 py-3 bg-gray-50 border border-gray-200 rounded-lg focus:outline-none focus:border-blue-900 focus:ring-1 focus:ring-blue-900 transition-colors"
        />
        <input
          type="password"
          placeholder="Password"
            onChange={(e)=>setPassword(e.target.value)}
          required
          className="w-full px-4 py-3 bg-gray-50 border border-gray-200 rounded-lg focus:outline-none focus:border-blue-900 focus:ring-1 focus:ring-blue-900 transition-colors"
        />

        <a
          href="#"
          className="text-sm text-gray-500 hover:text-blue-900 text-center block mt-2"
        >
          Forgot Password
        </a>

        <button className="w-full py-3 bg-blue-900 text-white font-bold rounded-lg shadow-md hover:bg-blue-800 transition-transform transform active:scale-95 mt-4">
          Login
        </button>
      </form>
    </div>
  );
};

export default LoginUser;
