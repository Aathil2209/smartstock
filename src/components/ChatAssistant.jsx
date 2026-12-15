
import { useEffect, useRef, useState } from "react";
import { askAssistant } from "../services/inventoryService.js";
import ProductThumb from "./ProductThumb.jsx";
import { money } from "../utils/format.js";

const STORAGE_KEY = "smartstock_chat";

const GREETING = {
  role: "assistant",
  content:
    "Vanakkam! 👋 I'm your SmartStock AI shopping assistant. Ask me in English, Tamil or Tanglish. I can find products, compare brands, check your budget and help with your cart!",
  productIds: [],
};

const SUGGESTIONS = [
  { label: "📱 Mobiles", text: "Show me all mobile phones" },
  { label: "🍎 iPhones", text: "Show me available iPhone products" },
  { label: "💻 Laptops", text: "Show me laptops" },
  { label: "🎧 Accessories", text: "Show me accessories" },
  { label: "💰 Under ₹1000", text: "Show products under ₹1000" },
  { label: "⚖️ Compare", text: "Compare popular products" },
  { label: "⭐ Best deals", text: "What are the best deals?" },
  { label: "🛒 My cart", text: "Check my cart total" },
];

function loadMessages() {
  try {
    const saved = JSON.parse(sessionStorage.getItem(STORAGE_KEY) || "null");
    if (Array.isArray(saved) && saved.length) return saved;
  } catch {
    // Ignore invalid saved messages.
  }
  return [GREETING];
}

export default function ChatAssistant({
  products = [],
  cart = {},
  units = 0,
  onAdd,
  onOpenCart,
  onCheckout,
}) {
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [input, setInput] = useState("");
  const [messages, setMessages] = useState(loadMessages);
  const [compareIds, setCompareIds] = useState([]);
  const [voiceBusy, setVoiceBusy] = useState(false);
  const [language, setLanguage] = useState("en-IN");

  const endRef = useRef(null);
  const inputRef = useRef(null);
  const recognitionRef = useRef(null);

  useEffect(() => {
    try {
      sessionStorage.setItem(
        STORAGE_KEY,
        JSON.stringify(messages.slice(-30))
      );
    } catch {
      // Ignore storage errors.
    }
  }, [messages]);

  useEffect(() => {
    endRef.current?.scrollIntoView({
      behavior: "smooth",
      block: "end",
    });
  }, [messages, open, busy, compareIds]);

  useEffect(() => {
    if (open) {
      setTimeout(() => inputRef.current?.focus(), 150);
    }
  }, [open]);

  useEffect(() => {
    return () => {
      recognitionRef.current?.stop?.();
    };
  }, []);

  const selectedProducts = compareIds
    .map((id) => products.find((p) => String(p.id) === id))
    .filter(Boolean);

  function toggleCompare(product) {
    const id = String(product.id);

    setCompareIds((current) => {
      if (current.includes(id)) {
        return current.filter((item) => item !== id);
      }

      if (current.length >= 4) {
        return current;
      }

      return [...current, id];
    });
  }

  function addAllSuggestions(ids) {
    const picks = [...new Set(ids)]
      .map((id) =>
        products.find((p) => String(p.id) === String(id))
      )
      .filter(
        (p) =>
          p &&
          Number(p.stock) > Number(cart[p.id] || 0)
      );

    if (!picks.length) {
      window.alert("No additional stock is available for these products.");
      return;
    }

    if (
      !window.confirm(
        `Add ${picks.length} suggested product(s) to your cart?`
      )
    ) {
      return;
    }

    picks.forEach(onAdd);
  }

  async function send(text) {
    const content = text.trim();

    if (!content || busy) return;

    const next = [
      ...messages,
      { role: "user", content },
    ];

    setMessages(next);
    setInput("");
    setBusy(true);

    try {
      const history = next
        .slice(-12)
        .map(({ role, content: message }) => ({
          role,
          content: message,
        }));

      const items = Object.entries(cart).map(
        ([productId, quantity]) => ({
          productId,
          quantity,
        })
      );

      const result = await askAssistant(history, items);

      setMessages([
        ...next,
        {
          role: "assistant",
          content: result.reply || "I couldn't find an answer. Please try again.",
          productIds: result.productIds || [],
        },
      ]);
    } catch (err) {
      setMessages([
        ...next,
        {
          role: "assistant",
          content:
            err.message ||
            "Something went wrong. Please try again.",
          error: true,
          productIds: [],
        },
      ]);
    } finally {
      setBusy(false);
    }
  }

  function startVoiceInput() {
    const SpeechRecognition =
      window.SpeechRecognition ||
      window.webkitSpeechRecognition;

    if (!SpeechRecognition) {
      window.alert(
        "Voice input is not supported in this browser. Try Chrome or Edge."
      );
      return;
    }

    if (voiceBusy) {
      recognitionRef.current?.stop();
      setVoiceBusy(false);
      return;
    }

    const recognition = new SpeechRecognition();
    recognition.lang = language;
    recognition.interimResults = false;
    recognition.maxAlternatives = 1;

    recognition.onstart = () => setVoiceBusy(true);

    recognition.onresult = (event) => {
      const spokenText = event.results?.[0]?.[0]?.transcript || "";
      setInput((current) =>
        current ? `${current} ${spokenText}` : spokenText
      );
    };

    recognition.onerror = () => {
      setVoiceBusy(false);
    };

    recognition.onend = () => {
      setVoiceBusy(false);
    };

    recognitionRef.current = recognition;
    recognition.start();
  }

  function clearChat() {
    if (!window.confirm("Clear this conversation?")) return;

    setMessages([GREETING]);
    setCompareIds([]);
    sessionStorage.removeItem(STORAGE_KEY);
  }

  return (
    <>
      {open && (
        <section className="chat chat--enhanced" aria-label="SmartStock AI assistant">
          <header className="chat__head">
            <div className="chat__brand">
              <div className="chat__avatar">🤖</div>
              <div>
                <strong>SmartStock AI</strong>
                <small className="chat__status">
                  <span className="chat__status-dot" />
                  {busy ? "Thinking..." : "Online · Shopping Assistant"}
                </small>
              </div>
            </div>

            <div className="chat__head-actions">
              <button
                type="button"
                className="chat__link"
                onClick={clearChat}
              >
                Clear
              </button>
              <button
                type="button"
                className="chat__close"
                onClick={() => setOpen(false)}
                aria-label="Close chat"
              >
                ×
              </button>
            </div>
          </header>

          <div className="chat__body" aria-live="polite">
            {messages.map((message, index) => (
              <div
                key={index}
                className={`chat__msg chat__msg--${message.role}${
                  message.error ? " is-error" : ""
                }`}
              >
                {message.role === "assistant" && (
                  <span className="chat__message-avatar">🤖</span>
                )}

                <div className="chat__message-content">
                  <p>{message.content}</p>

                  {(message.productIds || []).map((id) => {
                    const product = products.find(
                      (p) => String(p.id) === String(id)
                    );

                    if (!product) return null;

                    const inCart = Number(cart[product.id] || 0);
                    const stock = Number(product.stock || 0);
                    const alreadySelected = compareIds.includes(
                      String(product.id)
                    );

                    return (
                      <article className="chat__product" key={id}>
                        <ProductThumb product={product} size={64} />

                        <div className="chat__pinfo">
                          <strong>{product.name}</strong>
                          <small>{product.category}</small>
                          <strong className="chat__price">
                            {money(product.sellingPrice)}
                          </strong>
                          <small
                            className={
                              stock <= 3
                                ? "chat__stock chat__stock--low"
                                : "chat__stock"
                            }
                          >
                            {stock <= 3
                              ? `Only ${stock} left`
                              : `${stock} in stock`}
                          </small>
                        </div>

                        <div className="chat__product-actions">
                          <button
                            type="button"
                            className={`btn btn--sm ${
                              alreadySelected
                                ? "btn--primary"
                                : "btn--secondary"
                            }`}
                            onClick={() => toggleCompare(product)}
                          >
                            {alreadySelected ? "✓ Selected" : "⚖ Compare"}
                          </button>

                          <button
                            type="button"
                            className="btn btn--primary btn--sm"
                            onClick={() => onAdd(product)}
                            disabled={stock <= 0 || inCart >= stock}
                          >
                            {inCart > 0
                              ? `Add (${inCart}) +`
                              : "🛒 Add"}
                          </button>
                        </div>
                      </article>
                    );
                  })}

                  {(message.productIds || []).filter((id) =>
                    products.some((p) => String(p.id) === String(id))
                  ).length > 1 && (
                    <button
                      type="button"
                      className="btn btn--secondary btn--sm chat__add-all"
                      onClick={() => addAllSuggestions(message.productIds)}
                    >
                      🛒 Add all suggestions to cart
                    </button>
                  )}
                </div>
              </div>
            ))}

            {selectedProducts.length > 0 && (
              <section className="chat__compare" aria-label="Product comparison">
                <div className="chat__compare-head">
                  <strong>
                    ⚖ Product comparison ({selectedProducts.length}/4)
                  </strong>

                  <button
                    type="button"
                    className="chat__link"
                    onClick={() => setCompareIds([])}
                  >
                    Clear
                  </button>
                </div>

                <div className="chat__compare-grid">
                  {selectedProducts.map((product) => (
                    <article
                      className="chat__compare-card"
                      key={product.id}
                    >
                      <ProductThumb product={product} size={72} />
                      <strong>{product.name}</strong>
                      <span>{product.category}</span>
                      <b>{money(product.sellingPrice)}</b>
                      <small>
                        {product.stock} units available
                      </small>

                      <button
                        type="button"
                        className="chat__remove"
                        onClick={() => toggleCompare(product)}
                        aria-label={`Remove ${product.name}`}
                      >
                        Remove ×
                      </button>
                    </article>
                  ))}
                </div>

                {selectedProducts.length >= 2 && (
                  <div className="chat__compare-summary">
                    <strong>Quick comparison</strong>
                    <p>
                      Lowest price:{" "}
                      <b>
                        {
                          [...selectedProducts].sort(
                            (a, b) =>
                              Number(a.sellingPrice) -
                              Number(b.sellingPrice)
                          )[0].name
                        }
                      </b>
                    </p>
                    <p>
                      Highest stock:{" "}
                      <b>
                        {
                          [...selectedProducts].sort(
                            (a, b) =>
                              Number(b.stock) - Number(a.stock)
                          )[0].name
                        }
                      </b>
                    </p>
                    <small>
                      Compare actual product details before choosing.
                    </small>
                  </div>
                )}
              </section>
            )}

            {busy && (
              <div className="chat__msg chat__msg--assistant chat__typing">
                <span />
                <span />
                <span />
              </div>
            )}

            <div ref={endRef} />
          </div>

          {units > 0 && (
            <div className="chat__cartbar">
              <span>
                🛒 Cart: {units} {units === 1 ? "item" : "items"}
              </span>

              <span>
                <button
                  type="button"
                  className="btn btn--secondary btn--sm"
                  onClick={() => {
                    onOpenCart();
                    setOpen(false);
                  }}
                >
                  View cart
                </button>

                <button
                  type="button"
                  className="btn btn--primary btn--sm"
                  onClick={() => {
                    onCheckout();
                    setOpen(false);
                  }}
                >
                  Checkout
                </button>
              </span>
            </div>
          )}

          <div className="chat__suggestions-title">
            Explore SmartStock
          </div>

          <div className="chat__quick">
            {SUGGESTIONS.map((suggestion) => (
              <button
                key={suggestion.label}
                type="button"
                onClick={() => send(suggestion.text)}
                disabled={busy}
              >
                {suggestion.label}
              </button>
            ))}
          </div>

          <div className="chat__language">
            <label htmlFor="chat-language">Voice language</label>
            <select
              id="chat-language"
              value={language}
              onChange={(event) => setLanguage(event.target.value)}
            >
              <option value="en-IN">English</option>
              <option value="ta-IN">Tamil</option>
            </select>
          </div>

          <form
            className="chat__form"
            onSubmit={(event) => {
              event.preventDefault();
              send(input);
            }}
          >
            <input
              ref={inputRef}
              className="input"
              value={input}
              onChange={(event) => setInput(event.target.value)}
              placeholder="Ask in Tamil, Tanglish or English..."
              maxLength={500}
              aria-label="Message"
            />

            <button
              type="button"
              className={`btn btn--secondary chat__voice ${
                voiceBusy ? "is-listening" : ""
              }`}
              onClick={startVoiceInput}
              title="Voice input"
            >
              {voiceBusy ? "⏹" : "🎙"}
            </button>

            <button
              type="submit"
              className="btn btn--primary"
              disabled={busy || !input.trim()}
            >
              ➤
            </button>
          </form>
        </section>
      )}

      <button
        type="button"
        className="chat__fab"
        onClick={() => setOpen((current) => !current)}
        aria-label={open ? "Close assistant" : "Open shopping assistant"}
      >
        {open ? "×" : "✨ Ask AI"}
      </button>
    </>
  );
}
