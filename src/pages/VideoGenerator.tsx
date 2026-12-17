import { Link } from "react-router-dom";

export default function VideoGenerator() {
  return (
    <div className="min-h-screen flex flex-col items-center justify-center text-center p-6 bg-background text-foreground">
      <span className="text-xs uppercase tracking-widest text-primary mb-2">Big Update • 1 January</span>
      <h1 className="text-3xl font-bold mb-3">AI Video Generator — Coming Soon</h1>
      <p className="text-muted-foreground max-w-md mb-6">
        This feature requires heavy GPU servers and will launch in our upcoming 1 January update.
      </p>
      <Link to="/chat" className="px-5 py-2.5 rounded-lg bg-primary text-primary-foreground font-medium">
        Back to AI Chat
      </Link>
    </div>
  );
}
