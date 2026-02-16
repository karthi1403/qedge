import react from "react";
import { useState } from "react";
import { useNavigate } from "react-router-dom"; 
import axios from "axios";

const UserRegistration = () => {
      

    const navigate = useNavigate();             

    const [organisationName, setOrganisationName] = useState('');
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [confirmPassword, setConfirmPassword] = useState('');

const handleregister = async (e) => { // Added 'async'
    e.preventDefault();

    if (password !== confirmPassword) {
        alert("Passwords do not match!");
        return; // Added return to stop execution
    }
    
    // if (password.length < 6) {
    //     alert("Password must be at least 6 characters long!");
    //     return; // Added return to stop execution
    // } 
    
    // Moved try/catch INSIDE the function
    try {
        // Added 'await' so we wait for the backend to finish
        await axios.post('http://127.0.0.1:5000/api/auth/register', {
            org_name: organisationName, // Mapped to match your Python API requirement!
            email: email, 
            password: password
        });
        
        // Only navigates if the await finishes successfully without errors
        navigate('/dashboard'); 
        
    } catch (error) {
        console.error('Error registering user:', error);
        alert('Registration failed. Please try again.');
    }
}; // Function safely closes here now


    return ( 
        <div className="h-full flex flex-col justify-center items-center px-10">
            <h1 className="text-3xl font-bold text-gray-800 text-center mb-6">Create Account</h1>
            
            <form onSubmit={handleregister} className="w-full max-w-xs space-y-4">
                <input 
                    type="text" 
                    placeholder="Organisation Name" 
                    value={organisationName}
                    required
                    onChange={(e) => setOrganisationName(e.target.value)}
                    className="w-full px-4 py-3 bg-gray-50 border border-gray-200 rounded-lg focus:outline-none focus:border-blue-900 focus:ring-1 focus:ring-blue-900 transition-colors"
                />
                <input 
                    type="email" 
                    placeholder="Email" 
                    value={email}
                    required
                    onChange={(e) => setEmail(e.target.value)}
                    className="w-full px-4 py-3 bg-gray-50 border border-gray-200 rounded-lg focus:outline-none focus:border-blue-900 focus:ring-1 focus:ring-blue-900 transition-colors"
                />
                <input 
                    type="password" 
                    placeholder="Password" 
                    onChange={(e) => setPassword(e.target.value)}
                    required
                    value={password}
                    className="w-full px-4 py-3 bg-gray-50 border border-gray-200 rounded-lg focus:outline-none focus:border-blue-900 focus:ring-1 focus:ring-blue-900 transition-colors"
                />
                <input 
                    type="password" 
                    placeholder="Confirm Password" 
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    required
                    value={confirmPassword}
                    className="w-full px-4 py-3 bg-gray-50 border border-gray-200 rounded-lg focus:outline-none focus:border-blue-900 focus:ring-1 focus:ring-blue-900 transition-colors"
                />
                
                <button className="w-full py-3 bg-blue-900 text-white font-bold rounded-lg shadow-md hover:bg-blue-800 transition-transform transform active:scale-95 mt-4">
                    Sign Up
                </button>
            </form>
        </div>
     );
}
 
export default UserRegistration;
