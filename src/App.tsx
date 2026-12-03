import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { ThemeProvider } from "@/components/ThemeProvider";
import { BrowserRouter, Route, Routes } from "react-router-dom";
import { SplashProvider } from "@/components/SplashScreen";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import Index from "./pages/Index.tsx";
import NotFound from "./pages/NotFound.tsx";
import Auth from "./pages/Auth.tsx";
import Chat from "./pages/Chat.tsx";
import Images from "./pages/Images.tsx";
import Background from "./pages/Background.tsx";
import ObjectRemover from "./pages/ObjectRemover.tsx";
import TextToSpeech from "./pages/TextToSpeech.tsx";
import ThreeDModel from "./pages/ThreeDModel.tsx";
import RestorePhoto from "./pages/RestorePhoto.tsx";
import EnhancePhoto from "./pages/EnhancePhoto.tsx";
import WatermarkRemover from "./pages/WatermarkRemover.tsx";
import IdPhotoMaker from "./pages/IdPhotoMaker.tsx";
import VirtualTryOn from "./pages/VirtualTryOn.tsx";
import VideoGenerator from "./pages/VideoGenerator.tsx";
import ImageGenerator from "./pages/ImageGenerator.tsx";
import PromptLibrary from "./pages/PromptLibrary.tsx";
import PhotoCompress from "./pages/PhotoCompress.tsx";



import Pricing from "./pages/Pricing.tsx";

import Settings from "./pages/Settings.tsx";
import { ProtectedRoute } from "./components/ProtectedRoute.tsx";
import { CreditsProvider } from "./hooks/useCredits.tsx";

const queryClient = new QueryClient();

const App = () => (
  <QueryClientProvider client={queryClient}>
    <ThemeProvider>
    <TooltipProvider>
      <Toaster />
      <Sonner />
      <SplashProvider>
        <BrowserRouter>
          <CreditsProvider>
            <Routes>
              <Route path="/" element={<Index />} />
              <Route path="/auth" element={<Auth />} />
              <Route path="/pricing" element={<Pricing />} />
              <Route path="/chat" element={<ProtectedRoute><Chat /></ProtectedRoute>} />
              <Route path="/images" element={<ProtectedRoute><Images /></ProtectedRoute>} />
              <Route path="/background" element={<ProtectedRoute><Background /></ProtectedRoute>} />
              <Route path="/object-remover" element={<ProtectedRoute><ObjectRemover /></ProtectedRoute>} />
              <Route path="/tts" element={<ProtectedRoute><TextToSpeech /></ProtectedRoute>} />
              <Route path="/3d-model" element={<ProtectedRoute><ThreeDModel /></ProtectedRoute>} />
              <Route path="/restore-photo" element={<ProtectedRoute><RestorePhoto /></ProtectedRoute>} />
              <Route path="/enhance-photo" element={<ProtectedRoute><EnhancePhoto /></ProtectedRoute>} />
              <Route path="/photo-compress" element={<ProtectedRoute><PhotoCompress /></ProtectedRoute>} />
              <Route path="/watermark-remover" element={<ProtectedRoute><WatermarkRemover /></ProtectedRoute>} />
              <Route path="/id-photo" element={<ProtectedRoute><IdPhotoMaker /></ProtectedRoute>} />
              <Route path="/virtual-tryon" element={<ProtectedRoute><VirtualTryOn /></ProtectedRoute>} />
              <Route path="/video" element={<ProtectedRoute><VideoGenerator /></ProtectedRoute>} />
              <Route path="/image-generator" element={<ProtectedRoute><ImageGenerator /></ProtectedRoute>} />
              <Route path="/prompt-library" element={<ProtectedRoute><PromptLibrary /></ProtectedRoute>} />
              <Route path="/settings" element={<ProtectedRoute><Settings /></ProtectedRoute>} />
              <Route path="*" element={<NotFound />} />
            </Routes>
          </CreditsProvider>
        </BrowserRouter>
      </SplashProvider>
    </TooltipProvider>
    </ThemeProvider>
  </QueryClientProvider>
);

export default App;
