import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Smartphone, Lock, ArrowRight, MessageSquare, ShieldCheck, UserPlus, LogIn, KeyRound } from 'lucide-react';
import { User } from '../types';

interface LoginPageProps {
  onLogin: (user: User) => void;
}

const LoginPage: React.FC<LoginPageProps> = ({ onLogin }) => {
  const [isRegister, setIsRegister] = useState(false);
  const [loginMethod, setLoginMethod] = useState<'sms' | 'password'>('sms');
  
  // Form State
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState(''); // Only for register or password login
  const [code, setCode] = useState('');       // Only for sms login
  const [error, setError] = useState('');
  
  // Simulated Code Sent State
  const [codeSent, setCodeSent] = useState(false);

  const handleSendCode = () => {
    if (!phone || phone.length < 11) {
      setError('请输入有效的手机号');
      return;
    }
    setError('');
    setCodeSent(true);
    // Simulate SMS
    alert(`【心视界】您的验证码是 8888，5分钟内有效。`);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (!phone) {
      setError('请输入手机号');
      return;
    }

    // Get stored users for verification
    const existingUsersStr = localStorage.getItem('app_users');
    const existingUsers: User[] = existingUsersStr ? JSON.parse(existingUsersStr) : [];
    const foundUser = existingUsers.find(u => u.phone === phone);

    if (isRegister) {
      // REGISTRATION LOGIC
      if (!password || password.length < 6) {
        setError('密码至少需要6位');
        return;
      }
      
      if (foundUser) {
        setError('该手机号已注册，请直接登录');
        return;
      }

      const newUser: User = { phone, password };
      localStorage.setItem('app_users', JSON.stringify([...existingUsers, newUser]));
      
      // Auto login after register
      onLogin(newUser);

    } else {
      // LOGIN LOGIC
      if (loginMethod === 'sms') {
          if (code !== '8888') {
            setError('验证码错误 (测试验证码: 8888)');
            return;
          }
          // SMS Login bypasses password check, but we should try to load existing profile if present
          const userToLogin = foundUser || { phone };
          onLogin(userToLogin);
      } else {
          // Password Login
          if (!password) {
              setError('请输入密码');
              return;
          }
          
          if (!foundUser) {
              setError('该账号不存在，请先注册');
              return;
          }

          if (foundUser.password !== password) {
              setError('密码错误');
              return;
          }

          onLogin(foundUser);
      }
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 flex items-center justify-center p-4">
      <motion.div 
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="bg-white w-full max-w-sm rounded-2xl shadow-xl overflow-hidden border border-slate-200"
      >
        {/* Header Graphic */}
        <div className="bg-indigo-600 p-8 text-center relative overflow-hidden">
           <div className="absolute top-0 left-0 w-full h-full bg-[url('https://www.transparenttextures.com/patterns/cubes.png')] opacity-10"></div>
           <div className="relative z-10">
               <div className="w-16 h-16 bg-white/20 backdrop-blur-md rounded-2xl mx-auto flex items-center justify-center mb-4 shadow-inner">
                   <ShieldCheck className="w-8 h-8 text-white" />
               </div>
               <h1 className="text-2xl font-bold text-white mb-1">心视界</h1>
               <p className="text-indigo-100 text-sm opacity-90">用心记录，看见你的世界</p>
           </div>
        </div>

        {/* Tabs */}
        <div className="flex border-b border-slate-100">
          <button 
            onClick={() => { setIsRegister(false); setError(''); }}
            className={`flex-1 py-4 text-sm font-bold transition-colors ${!isRegister ? 'text-indigo-600 border-b-2 border-indigo-600 bg-indigo-50/50' : 'text-slate-400 hover:text-slate-600'}`}
          >
            登录
          </button>
          <button 
            onClick={() => { setIsRegister(true); setError(''); }}
            className={`flex-1 py-4 text-sm font-bold transition-colors ${isRegister ? 'text-indigo-600 border-b-2 border-indigo-600 bg-indigo-50/50' : 'text-slate-400 hover:text-slate-600'}`}
          >
            注册账号
          </button>
        </div>

        {/* Form */}
        <div className="p-8">
            {/* Login Method Toggle (Only when not registering) */}
            {!isRegister && (
                <div className="flex justify-center mb-6 bg-slate-100 p-1 rounded-lg">
                    <button 
                        type="button"
                        onClick={() => { setLoginMethod('sms'); setError(''); }}
                        className={`flex-1 py-1.5 text-xs font-bold rounded-md transition-all ${loginMethod === 'sms' ? 'bg-white text-indigo-600 shadow-sm' : 'text-slate-500'}`}
                    >
                        短信验证码
                    </button>
                    <button 
                        type="button"
                        onClick={() => { setLoginMethod('password'); setError(''); }}
                        className={`flex-1 py-1.5 text-xs font-bold rounded-md transition-all ${loginMethod === 'password' ? 'bg-white text-indigo-600 shadow-sm' : 'text-slate-500'}`}
                    >
                        密码登录
                    </button>
                </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-5">
                
                {/* Phone Input */}
                <div className="space-y-1">
                    <label className="text-xs font-semibold text-slate-500 uppercase ml-1">手机号码</label>
                    <div className="relative">
                        <Smartphone className="w-5 h-5 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                        <input 
                            type="tel" 
                            value={phone}
                            onChange={(e) => setPhone(e.target.value)}
                            placeholder="请输入手机号"
                            className="w-full pl-10 pr-4 py-3 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-indigo-500 outline-none transition-all text-slate-800 font-medium"
                        />
                    </div>
                </div>

                {isRegister ? (
                    /* Password Input (Register) */
                     <div className="space-y-1">
                        <label className="text-xs font-semibold text-slate-500 uppercase ml-1">设置密码</label>
                        <div className="relative">
                            <Lock className="w-5 h-5 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                            <input 
                                type="password" 
                                value={password}
                                onChange={(e) => setPassword(e.target.value)}
                                placeholder="设置6位以上密码"
                                className="w-full pl-10 pr-4 py-3 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-indigo-500 outline-none transition-all text-slate-800 font-medium"
                            />
                        </div>
                    </div>
                ) : (
                    /* Login Inputs */
                    loginMethod === 'sms' ? (
                        <div className="space-y-1">
                            <label className="text-xs font-semibold text-slate-500 uppercase ml-1">验证码</label>
                            <div className="flex gap-2">
                                <div className="relative flex-1">
                                    <MessageSquare className="w-5 h-5 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                                    <input 
                                        type="text" 
                                        value={code}
                                        onChange={(e) => setCode(e.target.value)}
                                        placeholder="输入验证码"
                                        className="w-full pl-10 pr-4 py-3 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-indigo-500 outline-none transition-all text-slate-800 font-medium"
                                    />
                                </div>
                                <button 
                                    type="button"
                                    onClick={handleSendCode}
                                    disabled={codeSent}
                                    className="px-4 py-2 bg-indigo-50 text-indigo-600 text-xs font-bold rounded-xl border border-indigo-100 hover:bg-indigo-100 transition-colors disabled:opacity-50"
                                >
                                    {codeSent ? '已发送' : '获取验证码'}
                                </button>
                            </div>
                        </div>
                    ) : (
                        <div className="space-y-1">
                            <label className="text-xs font-semibold text-slate-500 uppercase ml-1">密码</label>
                            <div className="relative">
                                <KeyRound className="w-5 h-5 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                                <input 
                                    type="password" 
                                    value={password}
                                    onChange={(e) => setPassword(e.target.value)}
                                    placeholder="请输入密码"
                                    className="w-full pl-10 pr-4 py-3 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-indigo-500 outline-none transition-all text-slate-800 font-medium"
                                />
                            </div>
                        </div>
                    )
                )}

                {error && (
                    <div className="p-3 bg-red-50 text-red-500 text-xs rounded-lg flex items-center gap-2">
                        <div className="w-1.5 h-1.5 bg-red-500 rounded-full"></div>
                        {error}
                    </div>
                )}

                <button 
                    type="submit"
                    className="w-full py-4 bg-indigo-600 text-white rounded-xl font-bold shadow-lg shadow-indigo-200 hover:bg-indigo-700 transform active:scale-95 transition-all flex items-center justify-center gap-2"
                >
                    {isRegister ? (
                        <>
                            <UserPlus className="w-5 h-5" />
                            立即注册
                        </>
                    ) : (
                         <>
                            <LogIn className="w-5 h-5" />
                            {loginMethod === 'sms' ? '验证登录' : '密码登录'}
                        </>
                    )}
                </button>
            </form>
        </div>
        
        <div className="p-4 bg-slate-50 text-center border-t border-slate-100">
            <p className="text-xs text-slate-400">
                登录即代表同意 <span className="text-indigo-600 cursor-pointer">用户协议</span> 和 <span className="text-indigo-600 cursor-pointer">隐私政策</span>
            </p>
        </div>
      </motion.div>
    </div>
  );
};

export default LoginPage;