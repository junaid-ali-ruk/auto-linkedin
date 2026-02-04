import { DashboardForm } from "./components/dashboard-form";

export default function Home() {
  return (
    <div className="p-6 md:p-12">
      <div className="max-w-5xl mx-auto space-y-12">
        <DashboardForm />
      </div>
    </div>
  );
}
