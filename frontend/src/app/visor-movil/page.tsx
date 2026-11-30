'use client';

export default function VisorMovilPage() {
  return (
    <div className="h-screen overflow-hidden bg-[#211108] flex items-center justify-center p-3">
      <div className="h-full max-h-[820px] w-[390px] max-w-[96vw] rounded-[42px] bg-[#160b05] p-2.5 border-2 border-[#C6A15B]/40 shadow-2xl flex flex-col">
        <div className="w-20 h-3.5 bg-[#160b05] rounded-b-xl mx-auto mb-1 flex items-center justify-center shrink-0">
          <div className="w-10 h-1 rounded-full bg-[#352115]" />
        </div>
        <div className="flex-1 min-h-0 w-full rounded-[30px] overflow-hidden bg-[#211108] border border-[#C6A15B]/20">
          <iframe
            src="/vendedor"
            title="Visor Móvil Joya Colonial"
            className="w-full h-full border-0"
          />
        </div>
      </div>
    </div>
  );
}
