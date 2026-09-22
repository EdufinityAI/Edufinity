import { Show } from "@clerk/react";
import { Navigate, Route, Routes } from "react-router";
import { SignInPage } from "@/auth/sign-in-page";
import { SignUpPage } from "@/auth/sign-up-page";
import { LandingPage } from "@/features/landing/landing-page";
import { LearningApp } from "@/features/learning/learning-app";

function HomePage() {
  return (
    <>
      <Show when="signed-out"><LandingPage /></Show>
      <Show when="signed-in"><LearningApp /></Show>
    </>
  );
}

export function App() {
  return (
    <Routes>
      <Route path="/" element={<HomePage />} />
      <Route path="/sign-in/*" element={<SignInPage />} />
      <Route path="/sign-up/*" element={<SignUpPage />} />
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
