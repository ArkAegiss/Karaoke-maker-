import { Authenticated, Unauthenticated, useQuery } from "convex/react";
import { api } from "../convex/_generated/api";
import { SignInForm } from "./SignInForm";
import { SignOutButton } from "./SignOutButton";
import { Toaster } from "sonner";
import { KaraokeApp } from "./components/KaraokeApp";

export default function App() {
  return (
    <div className="min-h-screen flex flex-col bg-[#121212]">
      <header className="sticky top-0 z-10 bg-[#1a1a1a]/90 backdrop-blur-sm h-16 flex justify-between items-center border-b border-gray-800 shadow-sm px-4">
        <h2 className="text-xl font-semibold text-white">KaraokeAI</h2>
        <Authenticated>
          <SignOutButton />
        </Authenticated>
      </header>
      <main className="flex-1 flex items-center justify-center p-8">
        <div className="w-full max-w-6xl mx-auto">
          <Content />
        </div>
      </main>
      <Toaster theme="dark" />
    </div>
  );
}

function Content() {
  const loggedInUser = useQuery(api.auth.loggedInUser);

  if (loggedInUser === undefined) {
    return (
      <div className="flex justify-center items-center">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-[#FF4081]"></div>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-8">
      <div className="text-center">
        <h1 className="text-5xl font-bold text-white mb-4">
          Karaoke<span className="text-[#FF4081]">AI</span>
        </h1>
        <Authenticated>
          <p className="text-xl text-gray-300">
            Transform any song into karaoke magic
          </p>
        </Authenticated>
        <Unauthenticated>
          <p className="text-xl text-gray-300">Sign in to get started</p>
        </Unauthenticated>
      </div>

      <Authenticated>
        <KaraokeApp />
      </Authenticated>

      <Unauthenticated>
        <div className="max-w-md mx-auto">
          <SignInForm />
        </div>
      </Unauthenticated>
    </div>
  );
}
