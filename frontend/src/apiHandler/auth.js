import axios from 'axios'

axios.defaults.withCredentials = true;
axios.defaults.baseURL = 'http://localhost/3000'


class AuthServices{
    async registerUser({name, email, password}){
        try {
            const data = await axios.post('/api/v1/users/register', {name, email, password})
            if(data.success){
                this.login({email, password});
            }else{
                return data.data;
            }
        } catch (error) {
            console.log('Auth Services :: registerUser :: error', error)
        }
    }

    async login({email, password}){
        try {
            return await axios.post('/api/v1/users/login', {email, password}); 
        } catch (error) {
            console.log('Auth Services :: login :: error', error);
        }
    }

    async getCurrentUser(){
        try {
            const data = await axios.get('/api/v1/users/current-user');
            if(data.success){
                return data.data;
            }
        } catch (error) {
            console.log("Auth Services :: login :: error", error);
        }
    }

    async logout(){
        try {
            const data = await axios.post('/api/v1/users/logout');
            if(data.success){
                return data;
            }
        } catch (error) {
            console.log("Auth Services :: logout :: error", error);
        }
    }

    async verifyEmail(){
        try {
            const data = await axios.get('/api/v1/users/verify-email/:verificationToken');
            if(data.success){
                return data;
            }
        } catch (error) {
            console.log("Auth Services :: verifyEmail :: error", error);
        }
    }

    async forgotPassword(){
        try {
            const data = await axios.post('/api/v1/users/forgot-password');
            if(data.success){
                return data;
            }
        } catch (error) {
            console.log("Auth Services :: forgotPassword :: error", error);
        }
    }

    async resetForgotPassword({password}){
        try {
            const data = await axios.post('/api/v1/users/reset-password/:resetToken', {password} )
            if(data.success){
                return data;
            }
        } catch (error) {
            console.log("Auth Services :: resetForgotPassword :: error", error);
        }
    }
}

