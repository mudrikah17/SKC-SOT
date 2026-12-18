import { envelope } from "../utils/response.js";
import { publicUser } from "../services/authService.js";
export function createAuthController(authService) {
  return {
    login: async (req,res,next) => { try{return res.status(200).json(envelope(true,"Login berhasil",await authService.login(req.body?.email,req.body?.password)));}catch(e){return next(e);} },
    logout: async (req,res,next) => { try{await authService.logout(req.user);return res.json(envelope(true,"Logout berhasil",null));}catch(e){return next(e);} },
    me: (req,res) => res.json(envelope(true,"Profil akun",publicUser(req.user))),
  };
}
