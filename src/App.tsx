// @ts-nocheck
import React, { useState, useEffect, useRef } from 'react';

// --- DỮ LIỆU THẺ BÀI ---
const CARD_DATA = {
  character: [
    { id: 'gau', name: 'Bạn Gấu', keywords: ['gấu'], emoji: '🐻', color: 'bg-amber-100 border-amber-400', shadow: 'shadow-[0_6px_0_#fbbf24]' },
    { id: 'tho', name: 'Bạn Thỏ', keywords: ['thỏ'], emoji: '🐰', color: 'bg-pink-100 border-pink-400', shadow: 'shadow-[0_6px_0_#f472b6]' },
    { id: 'meo', name: 'Bạn Mèo', keywords: ['mèo'], emoji: '🐱', color: 'bg-orange-100 border-orange-400', shadow: 'shadow-[0_6px_0_#fb923c]' },
    { id: 'voi', name: 'Bạn Voi', keywords: ['voi'], emoji: '🐘', color: 'bg-slate-100 border-slate-400', shadow: 'shadow-[0_6px_0_#94a3b8]' }
  ],
  place: [
    { id: 'cong_vien', name: 'Công viên', keywords: ['công viên'], emoji: '🎪', color: 'bg-emerald-100 border-emerald-400', shadow: 'shadow-[0_6px_0_#34d399]' },
    { id: 'khu_rung', name: 'Khu rừng', keywords: ['rừng'], emoji: '🌲', color: 'bg-green-100 border-green-500', shadow: 'shadow-[0_6px_0_#22c55e]' },
    { id: 'bai_bien', name: 'Bãi biển', keywords: ['biển'], emoji: '🏖️', color: 'bg-cyan-100 border-cyan-400', shadow: 'shadow-[0_6px_0_#22d3ee]' },
    { id: 'truong_hoc', name: 'Trường học', keywords: ['trường', 'lớp'], emoji: '🏫', color: 'bg-yellow-100 border-yellow-400', shadow: 'shadow-[0_6px_0_#facc15]' }
  ],
  object: [
    { id: 'qua_bong', name: 'Quả bóng', keywords: ['bóng'], emoji: '⚽', color: 'bg-red-100 border-red-400', shadow: 'shadow-[0_6px_0_#f87171]' },
    { id: 'chiec_o', name: 'Chiếc ô', keywords: ['ô', 'dù'], emoji: '☔', color: 'bg-indigo-100 border-indigo-400', shadow: 'shadow-[0_6px_0_#818cf8]' },
    { id: 'kem', name: 'Cây kem', keywords: ['kem'], emoji: '🍦', color: 'bg-rose-100 border-rose-400', shadow: 'shadow-[0_6px_0_#fb7185]' },
    { id: 'xe_dap', name: 'Xe đạp', keywords: ['xe đạp', 'xe'], emoji: '🚲', color: 'bg-blue-100 border-blue-400', shadow: 'shadow-[0_6px_0_#60a5fa]' }
  ]
};

export default function App() {
  const [gameState, setGameState] = useState('start'); // start, drawing, storytelling, feedback
  const [drawnCards, setDrawnCards] = useState([]);
  const [isListening, setIsListening] = useState(false);
  const [transcript, setTranscript] = useState('');
  const [isPlayingAudio, setIsPlayingAudio] = useState(false);
  const [aiFeedback, setAiFeedback] = useState('');

  const audioRef = useRef(null);
  const recognitionRef = useRef(null);
  const transcriptBuffer = useRef('');
  const isListeningRef = useRef(false);

  useEffect(() => {
    isListeningRef.current = isListening;
  }, [isListening]);

  // --- CẤU HÌNH ẨN DANH ĐỂ LOAD GIỌNG NỮ GOOGLE ---
  useEffect(() => {
    let meta = document.querySelector('meta[name="referrer"]');
    if (!meta) {
      meta = document.createElement('meta');
      meta.name = 'referrer';
      meta.content = 'no-referrer';
      document.head.appendChild(meta);
    }
  }, []);

  // --- THIẾT LẬP NHẬN DIỆN GIỌNG NÓI ---
  useEffect(() => {
    if ('SpeechRecognition' in window || 'webkitSpeechRecognition' in window) {
      const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
      recognitionRef.current = new SpeechRecognition();
      recognitionRef.current.continuous = true; // Cho phép nói câu dài
      recognitionRef.current.interimResults = true;
      recognitionRef.current.lang = 'vi-VN';

      recognitionRef.current.onresult = (event) => {
        let finalTranscript = '';
        let interimTranscript = '';

        for (let i = event.resultIndex; i < event.results.length; ++i) {
          if (event.results[i].isFinal) {
            finalTranscript += event.results[i][0].transcript + ' ';
          } else {
            interimTranscript += event.results[i][0].transcript;
          }
        }
        
        transcriptBuffer.current += finalTranscript;
        setTranscript(transcriptBuffer.current + interimTranscript);
      };

      recognitionRef.current.onerror = (event) => {
        console.warn("Lỗi Mic:", event.error);
        if (event.error !== 'no-speech') setIsListening(false);
      };

      recognitionRef.current.onend = () => {
         // Tránh trường hợp tự ngắt khi bé đang ngừng nghỉ suy nghĩ
         if (isListeningRef.current) {
             try {
                 recognitionRef.current.start();
             } catch (e) {}
         }
      };
    }
  }, []);

  // --- HÀM PHÁT ÂM THANH (AI VOICE) ---
  const speakText = (text, callback = null) => {
    if (audioRef.current) {
      audioRef.current.pause();
    }
    const url = `https://translate.google.com/translate_tts?ie=UTF-8&tl=vi&client=tw-ob&q=${encodeURIComponent(text)}`;
    const audio = new Audio(url);
    audioRef.current = audio;

    audio.onplay = () => setIsPlayingAudio(true);
    audio.onended = () => {
      setIsPlayingAudio(false);
      if (callback) callback();
    };
    audio.onerror = () => {
      setIsPlayingAudio(false);
      if (callback) callback();
    };

    audio.play().catch(e => {
      console.warn("Không thể phát âm thanh:", e);
      setIsPlayingAudio(false);
      if (callback) callback();
    });
  };

  const playSoundEffect = (type) => {
    let url = '';
    if (type === 'magic') url = 'https://assets.mixkit.co/active_storage/sfx/2000/2000-preview.mp3'; // Chuyển cảnh
    if (type === 'pop') url = 'https://assets.mixkit.co/active_storage/sfx/1114/1114-preview.mp3';   // Hiện thẻ
    if (type === 'success') url = 'https://assets.mixkit.co/active_storage/sfx/1435/1435-preview.mp3'; // Khen ngợi
    const audio = new Audio(url);
    audio.volume = 0.5;
    audio.play().catch(e => {});
  };

  // --- LOGIC TRÒ CHƠI ---
  const handleStartGame = async () => {
    // Xin quyền Mic ngay từ đầu
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      stream.getTracks().forEach(track => track.stop());
    } catch (error) {
      console.warn("Chưa cấp quyền Mic:", error);
    }

    playSoundEffect('magic');
    setGameState('drawing');
    
    // Rút thẻ ngẫu nhiên
    const randomChar = CARD_DATA.character[Math.floor(Math.random() * CARD_DATA.character.length)];
    const randomPlace = CARD_DATA.place[Math.floor(Math.random() * CARD_DATA.place.length)];
    const randomObj = CARD_DATA.object[Math.floor(Math.random() * CARD_DATA.object.length)];
    
    setDrawnCards([randomChar, randomPlace, randomObj]);

    const introText = `Hộp quà kì diệu mở ra! Chúng ta có: ${randomChar.name}, ở ${randomPlace.name}, và một ${randomObj.name}. Con hãy kể một câu chuyện về 3 thẻ này nhé!`;
    speakText(introText, () => {
        setGameState('storytelling');
    });
  };

  const toggleListening = () => {
    if (isListening) {
      // Dừng thu âm và chuyển sang chấm điểm
      setIsListening(false);
      recognitionRef.current?.stop();
      evaluateStory(transcript);
    } else {
      // Bắt đầu thu âm
      playSoundEffect('pop');
      setTranscript('');
      transcriptBuffer.current = '';
      try {
        recognitionRef.current?.start();
        setIsListening(true);
      } catch (e) {
        console.warn("Lỗi bật mic", e);
      }
    }
  };

  // PHÂN TÍCH CÂU CHUYỆN (AI LOGIC)
  const evaluateStory = (text) => {
    if (!text || text.trim() === '') {
      const msg = "Cô chưa nghe rõ con kể. Con bấm nút Micro để kể lại nhé!";
      setAiFeedback(msg);
      speakText(msg);
      return;
    }

    setGameState('feedback');
    const lowerText = text.toLowerCase();
    
    // Kiểm tra xem bé đã nhắc đến các thẻ chưa
    const missingCards = drawnCards.filter(card => {
      // Trả về true nếu KHÔNG tìm thấy bất kỳ keyword nào của thẻ trong lời bé nói
      return !card.keywords.some(kw => lowerText.includes(kw));
    });

    let feedbackMsg = "";
    if (missingCards.length === 0) {
      playSoundEffect('success');
      feedbackMsg = "Tuyệt vời quá! Con đã kể đủ cả 3 chi tiết. Câu chuyện rất sinh động. Lần sau con thử thêm lời thoại xem nhân vật nói gì nhé!";
    } else if (missingCards.length === 3) {
      feedbackMsg = `Câu chuyện rất thú vị, nhưng con quên mất các thẻ bài rồi. Hãy nhớ nhắc tới ${drawnCards[0].name}, ${drawnCards[1].name} và ${drawnCards[2].name} nhé!`;
    } else {
      const missingNames = missingCards.map(c => c.name).join(' và ');
      feedbackMsg = `Cô thấy con kể rất hay, nhưng hình như trong truyện chưa có sự xuất hiện của ${missingNames}. Con thử kể lại và ghép thêm chi tiết đó vào xem sao!`;
    }

    setAiFeedback(feedbackMsg);
    speakText(feedbackMsg);
  };

  // --- GIAO DIỆN CON ---
  const CardItem = ({ card, delayClass }) => (
    <div className={`flex flex-col items-center justify-center p-4 md:p-6 bg-white rounded-3xl border-4 animate-[bounceIn_0.8s_ease-out_forwards] opacity-0 ${delayClass} ${card.color} ${card.shadow}`}>
      <span className="text-6xl md:text-7xl mb-2 drop-shadow-md">{card.emoji}</span>
      <span className="font-bold text-lg md:text-xl text-slate-700 text-center">{card.name}</span>
    </div>
  );

  return (
    <div className="min-h-[640px] md:h-screen w-full bg-gradient-to-b from-sky-100 via-purple-100 to-pink-100 font-sans p-4 md:p-8 flex flex-col items-center relative overflow-hidden">
      
      {/* Nền mây trang trí */}
      <div className="absolute top-10 left-10 text-6xl opacity-40 animate-[wiggle_4s_ease-in-out_infinite]">☁️</div>
      <div className="absolute top-20 right-20 text-5xl opacity-40 animate-[wiggle_5s_ease-in-out_infinite_reverse]">☁️</div>

      {/* Header */}
      <div className="bg-white/70 backdrop-blur-md px-8 py-3 rounded-full shadow-sm mb-8 border-2 border-white flex items-center gap-3">
        <span className="text-3xl">🎁</span>
        <h1 className="text-2xl md:text-3xl font-extrabold text-transparent bg-clip-text bg-gradient-to-r from-purple-600 to-pink-500">
          Hộp Quà Kể Chuyện
        </h1>
      </div>

      {/* MÀN HÌNH CHÍNH TÙY THEO STATE */}
      <div className="w-full max-w-2xl flex-1 flex flex-col items-center justify-center relative">
        
        {/* STATE 1: BẮT ĐẦU */}
        {gameState === 'start' && (
          <div className="text-center animate-[popIn_0.5s_ease-out]">
            <div className="text-[120px] mb-4 hover:scale-110 transition-transform cursor-pointer drop-shadow-2xl" onClick={handleStartGame}>
              🎁
            </div>
            <p className="text-xl text-slate-600 font-medium mb-8">Bé hãy bấm vào hộp quà để nhận thẻ bài nhé!</p>
            <button 
              onClick={handleStartGame}
              className="px-10 py-5 bg-gradient-to-b from-pink-400 to-pink-500 text-white text-2xl font-bold rounded-full shadow-[0_8px_0_#be185d] hover:translate-y-1 hover:shadow-[0_4px_0_#be185d] transition-all"
            >
              Mở hộp quà ngay!
            </button>
          </div>
        )}

        {/* STATE 2 & 3: HIỂN THỊ THẺ VÀ THU ÂM */}
        {(gameState === 'drawing' || gameState === 'storytelling' || gameState === 'feedback') && (
          <div className="w-full flex flex-col items-center">
            
            {/* Vùng hiển thị 3 thẻ bài */}
            <div className="grid grid-cols-3 gap-3 md:gap-6 w-full mb-8">
              {drawnCards.map((card, index) => (
                <CardItem 
                  key={index} 
                  card={card} 
                  delayClass={index === 0 ? 'delay-100' : index === 1 ? 'delay-300' : 'delay-500'} 
                />
              ))}
            </div>

            {/* Vùng hướng dẫn / Lời nói của bé */}
            <div className="bg-white/80 backdrop-blur-sm w-full min-h-[140px] rounded-3xl p-6 border-4 border-white shadow-lg relative mb-8 flex flex-col items-center justify-center text-center">
               
               {gameState === 'drawing' && (
                 <p className="text-xl font-bold text-sky-600 animate-pulse">Cô đang trộn thẻ bài...</p>
               )}

               {gameState === 'storytelling' && !isListening && transcript === '' && (
                 <p className="text-xl font-bold text-slate-600">
                   Bé hãy bấm vào <span className="text-rose-500">Micro</span> và bắt đầu kể chuyện nhé!
                 </p>
               )}

               {gameState === 'storytelling' && isListening && (
                 <div className="w-full">
                    <p className="text-sm font-bold text-rose-500 mb-2 animate-pulse flex justify-center items-center gap-2">
                      <span className="w-3 h-3 bg-rose-500 rounded-full animate-ping"></span> Đang nghe bé kể...
                    </p>
                    <p className="text-lg md:text-xl text-slate-800 font-medium italic">
                      "{transcript || '...'}"
                    </p>
                 </div>
               )}

               {gameState === 'feedback' && (
                  <div className="w-full">
                     <p className="text-xl font-bold text-purple-600 mb-2">Cô nhận xét:</p>
                     <p className="text-lg text-slate-700">{aiFeedback}</p>
                  </div>
               )}

               {/* Nút Loa nghe lại (Chỉ hiện khi đang không thu âm) */}
               {!isListening && gameState !== 'drawing' && (
                 <button 
                    onClick={() => speakText(gameState === 'feedback' ? aiFeedback : `Con hãy kể chuyện về ${drawnCards[0].name}, ${drawnCards[1].name} và ${drawnCards[2].name} nhé.`)}
                    disabled={isPlayingAudio}
                    className={`absolute -top-5 -right-2 bg-sky-500 text-white p-3 rounded-full shadow-lg hover:bg-sky-600 transition-colors ${isPlayingAudio ? 'animate-pulse' : ''}`}
                  >
                    🔊
                  </button>
               )}
            </div>

            {/* Các Nút Tương Tác */}
            <div className="flex gap-4">
              {gameState === 'storytelling' && (
                <button
                  onClick={toggleListening}
                  disabled={isPlayingAudio && !isListening}
                  className={`flex items-center gap-3 px-8 py-5 rounded-[2rem] text-2xl font-bold transition-all ${
                    isListening 
                      ? 'bg-rose-500 text-white shadow-[0_0_30px_rgba(244,63,94,0.6)] scale-105'
                      : 'bg-white text-rose-500 border-4 border-rose-400 shadow-[0_8px_0_#fb7185] hover:translate-y-1 hover:shadow-[0_4px_0_#fb7185]'
                  } ${(isPlayingAudio && !isListening) ? 'opacity-50 grayscale' : ''}`}
                >
                  <span className="text-3xl">🎤</span>
                  {isListening ? 'Bấm để Nộp bài' : 'Bấm để Kể'}
                </button>
              )}

              {gameState === 'feedback' && (
                <button
                  onClick={() => { setGameState('storytelling'); setTranscript(''); setAiFeedback(''); }}
                  disabled={isPlayingAudio}
                  className={`px-8 py-4 bg-orange-400 text-white text-xl font-bold rounded-2xl shadow-[0_6px_0_#ea580c] hover:translate-y-1 hover:shadow-[0_3px_0_#ea580c] transition-all ${isPlayingAudio ? 'opacity-50' : ''}`}
                >
                  🔄 Kể lại truyện này
                </button>
              )}

              {gameState === 'feedback' && (
                <button
                  onClick={handleStartGame}
                  disabled={isPlayingAudio}
                  className={`px-8 py-4 bg-emerald-500 text-white text-xl font-bold rounded-2xl shadow-[0_6px_0_#059669] hover:translate-y-1 hover:shadow-[0_3px_0_#059669] transition-all ${isPlayingAudio ? 'opacity-50' : ''}`}
                >
                  🎁 Rút thẻ mới!
                </button>
              )}
            </div>

            {/* Dành cho Cô giáo - Phòng hờ STT lỗi */}
            {gameState === 'storytelling' && !isListening && transcript === '' && (
              <button 
                onClick={() => evaluateStory(drawnCards.map(c=>c.keywords[0]).join(' '))}
                className="mt-6 text-sm text-slate-400 hover:text-slate-600 underline"
              >
                Cô giáo xác nhận bé kể đúng (Bỏ qua Micro)
              </button>
            )}

          </div>
        )}

      </div>

      {/* CSS Animations */}
      <style dangerouslySetInnerHTML={{__html: `
        @keyframes popIn {
          0% { transform: scale(0.5); opacity: 0; }
          70% { transform: scale(1.1); opacity: 1; }
          100% { transform: scale(1); opacity: 1; }
        }
        @keyframes bounceIn {
          0% { transform: translateY(50px); opacity: 0; }
          60% { transform: translateY(-10px); opacity: 1; }
          100% { transform: translateY(0); opacity: 1; }
        }
        @keyframes wiggle {
          0%, 100% { transform: translateX(0); }
          50% { transform: translateX(20px); }
        }
        .delay-100 { animation-delay: 0.1s; }
        .delay-300 { animation-delay: 0.3s; }
        .delay-500 { animation-delay: 0.5s; }
      `}} />
    </div>
  );
}