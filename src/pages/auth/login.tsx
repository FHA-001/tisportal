import { useState } from 'react';

import { motion, AnimatePresence } from 'framer-motion';

import { Input } from '@/components/ui/input';

import { Button } from '@/components/ui/button';

import { Label } from '@/components/ui/label';

import { Eye, EyeOff, Loader2, Lock } from 'lucide-react';

import { useLocation } from 'wouter';

import { toast } from 'sonner';

import { SCHOOL_CONFIG } from '@/lib/app-config';

import { TISLogo } from '@/components/shared/tis-logo';

import { ThemeToggle } from '@/components/shared/theme-toggle';

import { loginStudent, StudentSession } from '@/lib/auth-utils';

import { loginPortalUser, prepareForStudentLogin } from '@/lib/portal-auth';

import {

  isRateLimited,

  recordFailedAttempt,

  recordSuccessfulAttempt,

  getRemainingAttempts,

  getLockoutRemainingTime,

  formatLockoutTime,

} from '@/lib/rate-limiter';



const PORTAL_ROLES = ['admin', 'teacher', 'accountant', 'parent'] as const;



export default function Login() {

  const [, setLocation] = useLocation();

  const [identifier, setIdentifier] = useState('');

  const [password, setPassword] = useState('');

  const [isLoading, setIsLoading] = useState(false);

  const [showPassword, setShowPassword] = useState(false);

  const [errorMsg, setErrorMsg] = useState('');



  const showFailedAttempt = (rateKey: string, message = 'Invalid credentials.') => {

    recordFailedAttempt(rateKey);

    const remaining = getRemainingAttempts(rateKey);



    if (remaining > 0) {

      setErrorMsg(`${message} ${remaining} attempts remaining.`);

    } else {

      setErrorMsg('Too many failed attempts. Account locked for 15 minutes.');

    }

  };



  const handleLogin = async (e: React.FormEvent) => {

    e.preventDefault();



    const id = identifier.trim();

    const rateKey = `login_${id.toLowerCase()}`;



    if (isRateLimited(rateKey)) {

      const lockoutTime = getLockoutRemainingTime(rateKey);

      setErrorMsg(

        `Too many failed attempts. Please try again in ${formatLockoutTime(lockoutTime)}`

      );

      return;

    }



    setIsLoading(true);

    setErrorMsg('');



    // Student custom-auth path. prepareForStudentLogin clears any stale
    // Supabase session so the two auth systems cannot leak into each other.
    const attemptStudentLogin = async (): Promise<StudentSession | null> => {

      await prepareForStudentLogin();

      const { session, error } = await loginStudent(id, password);

      if (error || !session) return null;

      return session;

    };



    const finishStudentLogin = (session: StudentSession) => {

      recordSuccessfulAttempt(rateKey);

      toast.success(`Welcome back, ${session.full_name}`);

      setLocation('/student');

    };



    // Identifiers containing '@' are normally staff/parent emails and use
    // Supabase Auth. Because student usernames are not guaranteed to exclude
    // '@', a failed portal login falls back to the student RPC before
    // reporting failure. Non-'@' identifiers can only be student usernames
    // (Supabase Auth requires an email), so they skip the portal attempt.
    // The actual role is always resolved server-side after authentication.
    const isEmailIdentifier = id.includes('@');



    if (isEmailIdentifier) {

      const result = await loginPortalUser(id, password, [...PORTAL_ROLES]);



      if (result.role) {

        setIsLoading(false);

        recordSuccessfulAttempt(rateKey);

        toast.success(`Welcome back${result.full_name ? `, ${result.full_name}` : ''}`);



        switch (result.role) {

          case 'admin':

            setLocation('/admin');

            break;

          case 'accountant':

            setLocation('/accountant');

            break;

          case 'parent':

            setLocation('/parent');

            break;

          default:

            setLocation('/teacher');

        }

        return;

      }



      // Fallback: the identifier may be a student username containing '@'.
      const studentSession = await attemptStudentLogin();

      setIsLoading(false);



      if (studentSession) {

        finishStudentLogin(studentSession);

        return;

      }



      showFailedAttempt(rateKey, result.error || 'Invalid credentials.');

      return;

    }



    const studentSession = await attemptStudentLogin();

    setIsLoading(false);



    if (studentSession) {

      finishStudentLogin(studentSession);

      return;

    }



    showFailedAttempt(rateKey, 'Invalid credentials.');

  };



  return (

    <div className="min-h-[100dvh] flex items-center justify-center p-4 relative overflow-hidden">

      <div

        className="absolute inset-0 bg-cover bg-center bg-no-repeat"

        style={{

          backgroundImage: "url('/school-background.jpg')",

          backgroundSize: 'cover',

          backgroundPosition: 'center',

        }}

      />

      <div className="absolute inset-0 bg-black/18" />



      <motion.div

        initial={{ opacity: 0, y: 20 }}

        animate={{ opacity: 1, y: 0 }}

        className="w-full max-w-md z-10"

      >

        <div className="bg-card rounded-2xl border border-border shadow-2xl overflow-hidden flex flex-col">

          <div className="px-8 py-8 text-center bg-gradient-to-r from-navy-800 to-navy-900 relative">

            <div className="absolute top-4 right-4 text-white">

              <ThemeToggle />

            </div>

            <div className="flex justify-center mb-4">

              <TISLogo size="lg" />

            </div>

            <h1 className="text-xl font-heading font-bold text-white mb-1">

              {SCHOOL_CONFIG.name}

            </h1>

            <p className="text-navy-200 text-sm">{SCHOOL_CONFIG.location}</p>

          </div>



          <div className="p-6 md:p-8 flex-1">

            <form onSubmit={handleLogin} className="space-y-4">

              <AnimatePresence mode="wait">

                {errorMsg && (

                  <motion.div

                    initial={{ opacity: 0, height: 0 }}

                    animate={{ opacity: 1, height: 'auto' }}

                    exit={{ opacity: 0, height: 0 }}

                    className="mb-4 bg-destructive/10 text-destructive text-sm p-3 rounded-lg border border-destructive/20 text-center"

                  >

                    {errorMsg}

                  </motion.div>

                )}

              </AnimatePresence>



              <div className="space-y-2">

                <Label htmlFor="identifier">Username or Email</Label>

                <Input

                  id="identifier"

                  type="text"

                  autoComplete="username"

                  placeholder="Enter your username or email"

                  className="h-11 border-input bg-transparent rounded-md"

                  value={identifier}

                  onChange={(e) => setIdentifier(e.target.value)}

                  required

                />

              </div>

              <div className="space-y-2 relative">

                <Label htmlFor="password">Password</Label>

                <div className="relative">

                  <Input

                    id="password"

                    type={showPassword ? 'text' : 'password'}

                    autoComplete="current-password"

                    className="h-11 border-input bg-transparent rounded-md pr-10"

                    value={password}

                    onChange={(e) => setPassword(e.target.value)}

                    required

                  />

                  <button

                    type="button"

                    className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"

                    onClick={() => setShowPassword(!showPassword)}

                    title={showPassword ? 'Hide Password' : 'Show Password'}

                  >

                    {showPassword ? (

                      <EyeOff className="w-4 h-4" />

                    ) : (

                      <Eye className="w-4 h-4" />

                    )}

                  </button>

                </div>

              </div>



              <Button

                type="submit"

                className="w-full h-11 bg-navy-800 hover:bg-navy-900 text-white mt-2"

                disabled={isLoading}

              >

                {isLoading ? (

                  <Loader2 className="w-4 h-4 animate-spin mr-2" />

                ) : null}

                {isLoading ? 'Signing in...' : 'Sign In'}

              </Button>



              <div className="text-center pt-2 space-y-1">

                <p className="text-sm text-amber-600 dark:text-amber-400 font-medium">

                  For forgotten password, contact school admin/secretary

                </p>

                <button

                  type="button"

                  onClick={() => setLocation('/signup')}

                  className="text-sm text-primary hover:underline font-medium"

                >

                  New student? Sign up for an account

                </button>

                <button

                  type="button"

                  onClick={() => setLocation('/school-fees')}

                  className="text-sm text-primary hover:underline font-medium"

                >

                  View School Fees

                </button>

              </div>

            </form>



            <div className="mt-4 pt-4 border-t border-border/50 text-center">

              <div className="flex items-center justify-center gap-2 text-xs text-muted-foreground">

                <Lock className="w-3 h-3" />

                <span>Secure login</span>

                <span className="mx-1">•</span>

                <button

                  type="button"

                  onClick={() => setLocation('/privacy-policy')}

                  className="hover:underline"

                >

                  Privacy Policy

                </button>

              </div>

            </div>

          </div>

        </div>



        <div className="text-center mt-6 text-navy-200/60 text-sm">

          © {new Date().getFullYear()} {SCHOOL_CONFIG.name}. All rights reserved.

        </div>

      </motion.div>

    </div>

  );

}
