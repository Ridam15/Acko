import React, { useState, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { Card, CardHeader, CardTitle, CardDescription, CardContent, CardFooter } from '../components/ui/card';
import { Input } from '../components/ui/input';
import { Label } from '../components/ui/label';
import { Button } from '../components/ui/button';

const LoginPage = () => {
  const navigate = useNavigate();
  const { signIn, user, profile, loading: authLoading } = useAuth();
  const [formData, setFormData] = useState({
    email: '',
    password: ''
  });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  // Redirect if already authenticated
  useEffect(() => {
    if (!authLoading && user && profile?.profile?.role === 'agent') {
      navigate('/queue', { replace: true });
    }
  }, [user, profile, authLoading, navigate]);

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: value
    }));
    // Clear error when user starts typing
    if (error) setError('');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    // Prevent multiple submissions
    if (loading) return;
    
    setError('');
    setLoading(true);

    try {
      const result = await signIn(formData.email, formData.password);

      // Check if user is an agent
      if (result.profile?.role !== 'agent') {
        throw new Error('Access denied. Only agents can access this application.');
      }

      console.log('✅ Login successful, redirecting to /queue');
      
      // Use replace to prevent back navigation to login page
      navigate('/queue', { replace: true });

    } catch (error) {
      console.error('Authentication error:', error.message);
      setError(error.message);
    } finally {
      setLoading(false);
    }
  };

  // Show loading spinner while auth is initializing
  if (authLoading) {
    return (
      <div className="auth-page-container">
        <div className="glass-panel w-full max-w-md p-8 relative flex items-center justify-center">
          <div className="text-center">
            {/* <div className="w-16 h-16 mx-auto mb-4 flex items-center justify-center animate-pulse">
              <img 
                src="/acko-insurance-logo-icon.webp" 
                alt="ACKO Insurance" 
                className="w-full h-full object-contain"
              />
            </div> */}
            <p className="text-slate-600">Loading...</p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="auth-page-container">
      {/* Left side - Logo and branding */}
      <div className="auth-left-content">
        {/* <img 
          src="/acko-insurance-logo-icon.webp" 
          alt="ACKO Insurance" 
          className="auth-logo"
        /> */}
        <h1 className="auth-title">Agent Dashboard</h1>
        <p className="auth-subtitle">
          Professional customer support platform for insurance agents
        </p>
      </div>

      {/* Right side - Login form */}
      <div className="auth-right-content">
        <div className="glass-panel w-full max-w-md p-8 relative">
        {/* Decorative glassmorphism elements */}
        <div className="absolute top-4 right-4 w-20 h-20 bg-gradient-to-br from-purple-400/30 to-blue-400/30 rounded-full blur-xl animate-pulse"></div>
        <div className="absolute bottom-4 left-4 w-16 h-16 bg-gradient-to-br from-blue-400/30 to-green-400/30 rounded-full blur-lg animate-pulse delay-1000"></div>
        <div className="absolute top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2 w-32 h-32 bg-gradient-to-br from-pink-400/20 to-purple-400/20 rounded-full blur-2xl animate-pulse delay-500"></div>
        
        <div className="text-center mb-8 relative z-10">

          <h1 className="text-3xl font-bold mb-2" style={{ color: 'var(--auth-text-primary)' }}>Welcome Back</h1>
          <br />
          {/* <p style={{ color: 'var(--text-secondary)' }}>Enter your credentials to access your account</p> */}
        </div>
        
        <form onSubmit={handleSubmit} className="space-y-6">
          <div className="space-y-2">
            <Label htmlFor="email" className="text-sm font-semibold" style={{ color: 'var(--auth-text-primary)' }}>Email address</Label>
            <Input
              id="email"
              name="email"
              type="email"
              autoComplete="email"
              required
              placeholder="agent@acko.com"
              value={formData.email}
              onChange={handleInputChange}
              className="h-12 glass-input"
              style={{
                backgroundColor: 'var(--auth-input-bg)',
                borderColor: 'var(--auth-input-border)',
                color: 'var(--auth-input-text)'
              }}
              variant="default"
            />
          </div>
          
          <div className="space-y-2">
            <Label htmlFor="password" className="text-sm font-semibold" style={{ color: 'var(--auth-text-primary)' }}>Password</Label>
            <Input
              id="password"
              name="password"
              type={showPassword ? "text" : "password"}
              autoComplete="current-password"
              required
              placeholder="••••••••"
              value={formData.password}
              onChange={handleInputChange}
              className="h-12 glass-input"
              style={{
                backgroundColor: 'var(--auth-input-bg)',
                borderColor: 'var(--auth-input-border)',
                color: 'var(--auth-input-text)'
              }}
              variant="default"
            />
            <div className="flex items-center space-x-1.5 mt-0.5">
              <input
                type="checkbox"
                id="showPassword"
                checked={showPassword}
                onChange={(e) => setShowPassword(e.target.checked)}
                className="w-3.5 h-3.5 rounded border-2 focus:ring-1 focus:ring-white/20 transition-all duration-200 flex-shrink-0"
                style={{
                  backgroundColor: showPassword ? 'var(--accent-color)' : 'var(--auth-input-bg)',
                  borderColor: 'var(--auth-input-border)',
                  accentColor: 'var(--accent-color)',
                  width: '1rem',
                  marginLeft: '0',
                  margin:'0.8rem',
                }}
              />
              <Label 
                htmlFor="showPassword" 
                className="text-xs cursor-pointer select-none"
                style={{ color: 'var(--auth-text-muted)' }}
              >
                Show password
              </Label>
            </div>
          </div>

          {error && (
            <div className="glass-panel--secondary p-4 border-l-4 border-red-400" style={{ backgroundColor: 'rgba(254, 226, 226, 0.9)' }}>
              <p className="text-sm text-red-700 text-center font-medium">{error}</p>
            </div>
          )}

          <Button
            type="submit"
            disabled={loading}
            className="w-full h-12 text-base bg-white/20 border-white/30 text-white hover:bg-white/30 hover:border-white/50"
            variant="default"
          >
            {loading ? (
              <span className="flex items-center">
                <svg className="animate-spin -ml-1 mr-3 h-5 w-5 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                </svg>
                Signing In...
              </span>
            ) : (
              'Sign In'
            )}
          </Button>
          
          <div className="text-center text-sm">
            <span style={{ color: 'var(--text-secondary)' }}>Don't have an account? </span>
            <Link 
              to="/signup" 
              className="font-semibold transition-colors"
              style={{ color: 'var(--primary-color)' }}
              onMouseOver={(e) => e.target.style.color = 'var(--primary-dark)'}
              onMouseOut={(e) => e.target.style.color = 'var(--primary-color)'}
            >
              Sign Up
            </Link>
          </div>
        </form>
        </div>
      </div>
    </div>
  );
};

export default LoginPage;
