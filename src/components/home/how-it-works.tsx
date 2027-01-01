import { CalendarCheck, ShoppingBasket, Truck } from "lucide-react";

const steps = [
  { icon: ShoppingBasket, title: "Pick your meat", text: "Tap a photo. Choose how much you want." },
  { icon: CalendarCheck, title: "Choose a time", text: "Fastest delivery, or pick a time that suits you." },
  { icon: Truck, title: "Pay at the door", text: "Pay cash or UPI when your order arrives." },
];

export function HowItWorks() {
  return (
    <ol className="grid gap-3 md:grid-cols-3 md:gap-5">
      {steps.map((step, index) => (
        <li key={step.title} className="relative flex items-center gap-4 rounded-3xl bg-white p-5 shadow-card ring-1 ring-stone-200/70 md:flex-col md:items-start md:p-7">
          <span className="grid h-16 w-16 shrink-0 place-items-center rounded-2xl bg-brand-600 text-white shadow-glow">
            <step.icon className="h-8 w-8" aria-hidden />
          </span>
          <div>
            <p className="text-xs font-black tracking-wider text-brand-600 uppercase">Step {index + 1}</p>
            <h3 className="mt-0.5 text-xl font-black text-ink">{step.title}</h3>
            <p className="mt-1 text-base leading-snug text-stone-600">{step.text}</p>
          </div>
        </li>
      ))}
    </ol>
  );
}
