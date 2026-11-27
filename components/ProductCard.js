import { useEffect, useRef, useState } from "react";
import Image from "next/image";

export default function ProductCard({ product, onBook }) {
    const options = Array.isArray(product.options) ? product.options : [];
    const images = Array.isArray(product.images)
        ? product.images.filter((image) => typeof image === "string" && image.trim())
        : [];
    const productImages = images.length > 0
        ? images
        : product.image
            ? [product.image]
            : [];
    const pricedOptions = options.filter((opt) => {
        const price = Number(opt.price || opt.pricePerSet);

        return Number.isFinite(price) && price > 0;
    });
    const isSoldOut =
        product?.soldOut ||
        product?.status?.toLowerCase() === "sold-out" ||
        pricedOptions.length === 0;
    const [selected, setSelected] = useState(pricedOptions[0] || null);
    const [selectedImageIndex, setSelectedImageIndex] = useState(0);
    const [isGalleryOpen, setIsGalleryOpen] = useState(false);
    const swipeStartX = useRef(null);
    const touchStartX = useRef(null);
    const didSwipe = useRef(false);

    const changeImage = (direction) => {
        setSelectedImageIndex((currentIndex) =>
            (currentIndex + direction + productImages.length) % productImages.length,
        );
    };

    const handleImagePointerDown = (event) => {
        if (event.pointerType !== "mouse" || event.button !== 0) return;
        didSwipe.current = false;
        swipeStartX.current = event.clientX;
    };

    const handleImagePointerUp = (event) => {
        if (event.pointerType !== "mouse" || swipeStartX.current === null) return;

        const swipeDistance = event.clientX - swipeStartX.current;
        swipeStartX.current = null;

        if (Math.abs(swipeDistance) >= 40) {
            didSwipe.current = true;
            changeImage(swipeDistance < 0 ? 1 : -1);
        }
    };

    const handleImageTouchStart = (event) => {
        didSwipe.current = false;
        touchStartX.current = event.changedTouches[0]?.clientX ?? null;
    };

    const handleImageTouchEnd = (event) => {
        if (touchStartX.current === null) return;

        const touchEndX = event.changedTouches[0]?.clientX;
        const swipeDistance = touchEndX - touchStartX.current;
        touchStartX.current = null;

        if (Number.isFinite(swipeDistance) && Math.abs(swipeDistance) >= 40) {
            didSwipe.current = true;
            changeImage(swipeDistance < 0 ? 1 : -1);
        }
    };

    useEffect(() => {
        if (!isGalleryOpen) return;

        const handleKeyDown = (event) => {
            if (event.key === "Escape") {
                setIsGalleryOpen(false);
            } else if (event.key === "ArrowLeft") {
                event.preventDefault();
                setSelectedImageIndex(
                    (currentIndex) =>
                        (currentIndex - 1 + productImages.length) % productImages.length,
                );
            } else if (event.key === "ArrowRight") {
                event.preventDefault();
                setSelectedImageIndex(
                    (currentIndex) => (currentIndex + 1) % productImages.length,
                );
            }
        };

        window.addEventListener("keydown", handleKeyDown);
        return () => window.removeEventListener("keydown", handleKeyDown);
    }, [isGalleryOpen, productImages.length]);

    if (isSoldOut) {
        return null;
    }

    const discountText = selected?.discount?.trim();

    const showDiscount =
        discountText &&
        !["no discount", "n/a", "none", "0"].includes(
            discountText.toLowerCase()
        );

    return (
        <>
            <div className="col-lg-4 col-sm-6 mb-4 d-flex">
                <div className="card-m-01">
                    <div className="card-pick">
                        <button
                            type="button"
                            className="product-image-open"
                            aria-label={`View ${product.title || "product"} image gallery`}
                            onClick={() => {
                                if (didSwipe.current) {
                                    didSwipe.current = false;
                                    return;
                                }
                                setIsGalleryOpen(true);
                            }}
                        >
                            <Image
                                src={productImages[selectedImageIndex]}
                                width={400}
                                height={400}
                                alt={product.title?.replace(/&amp;/g, "&")}
                                draggable={false}
                                onPointerDown={handleImagePointerDown}
                                onPointerUp={handleImagePointerUp}
                                onPointerCancel={() => {
                                    swipeStartX.current = null;
                                }}
                                onTouchStart={handleImageTouchStart}
                                onTouchEnd={handleImageTouchEnd}
                                onTouchCancel={() => {
                                    touchStartX.current = null;
                                }}
                                style={{ objectFit: "contain", touchAction: "pan-y" }}
                            />
                        </button>
                        {productImages.length > 1 && (
                            <div className="product-image-navigation">
                                <button
                                    type="button"
                                    className="product-image-arrow"
                                    aria-label="Show previous product image"
                                    onClick={() => changeImage(-1)}
                                >
                                    <svg viewBox="0 0 24 24" aria-hidden="true">
                                        <path d="m15 18-6-6 6-6" />
                                    </svg>
                                </button>
                                <button
                                    type="button"
                                    className="product-image-arrow"
                                    aria-label="Show next product image"
                                    onClick={() => changeImage(1)}
                                >
                                    <svg viewBox="0 0 24 24" aria-hidden="true">
                                        <path d="m9 18 6-6-6-6" />
                                    </svg>
                                </button>
                            </div>
                        )}
                    </div>
                    {productImages.length > 1 && (
                        <div className="product-image-thumbnails" aria-label="Product images">
                            {productImages.map((image, index) => (
                                <button
                                    key={`${image}-${index}`}
                                    type="button"
                                    className={`product-image-thumbnail ${
                                        selectedImageIndex === index ? "is-selected" : ""
                                    }`}
                                    aria-label={`View image ${index + 1} of ${productImages.length}`}
                                    aria-pressed={selectedImageIndex === index}
                                    onClick={() => setSelectedImageIndex(index)}
                                >
                                    <Image
                                        src={image}
                                        width={64}
                                        height={64}
                                        alt=""
                                        style={{ objectFit: "cover" }}
                                    />
                                </button>
                            ))}
                        </div>
                    )}
                    <h6> {product.title?.replace(/&amp;/g, "&")}</h6>
                    <p className="mut">
                        H/S: {product.hsSize} | Base: {product.baseSize}
                    </p>

                    {isSoldOut ? (
                        <div className="sold-out-box">
                            Sold Out
                        </div>
                    ) : (
                    <div className="form-ff">
                        <select
                            className="form-select me-2"
                            value={selected?.label || ""}
                            onChange={(e) =>
                                setSelected(
                                    pricedOptions.find((o) => o.label === e.target.value),
                                )
                            }
                        >
                            {pricedOptions.map((opt, i) => (
                                <option key={i} value={opt.label}>
                                    {opt.label}
                                </option>
                            ))}
                        </select>

                        <div className="fw-bold-bg">
                            £ {selected.price || selected.pricePerSet}
                        </div>
                    </div>
                    )}

                    <div className="di-sec">
                        {/* {selected.discount && <p className="small-p">{selected.discount}</p>} */}
                        {showDiscount && (
                            <p className="small-p">{discountText}</p>
                        )}
                    </div>

                    {/* <p className="small-c">Yard: {product.yard}</p> */}

                    <button
                        className="btn btnii"
                        onClick={() => {
                            if (isSoldOut) {
                                onBook({
                                    title: product?.title || "",
                                    option: "Notify me when available",
                                    price: "",
                                    size: `H/S: ${product?.hsSize || "NA"} | Base: ${product?.baseSize || "NA"}`,
                                    discount: "NA",
                                    yard: product?.yard || "NA",
                                    status: "Out of Stock",
                                });
                                return;
                            }

                            onBook({
                                title: product?.title || "",
                                option: selected?.label || "",
                                price: selected?.price || selected?.pricePerSet || "",
                                size: `H/S: ${product?.hsSize || "NA"} | Base: ${product?.baseSize || "NA"}`,
                                discount:
                                    selected?.discount !== undefined &&
                                        selected?.discount !== null &&
                                        selected?.discount !== ""
                                        ? selected.discount
                                        : "NA",
                                yard: product?.yard || "NA",
                                status: "In-Stock",
                            });
                        }}
                    >
                        {isSoldOut ? "Notify Me" : "Enquire Now"}
                    </button>
                </div>
                {isGalleryOpen && (
                    <div
                        className="product-gallery-lightbox"
                        role="dialog"
                        aria-modal="true"
                        aria-label={`${product.title || "Product"} image gallery`}
                        onClick={() => setIsGalleryOpen(false)}
                    >
                        <div
                            className="product-gallery-lightbox-content"
                            onClick={(event) => event.stopPropagation()}
                        >
                            <button
                                type="button"
                                className="product-gallery-close"
                                aria-label="Close image gallery"
                                onClick={() => setIsGalleryOpen(false)}
                            >
                                <svg viewBox="0 0 24 24" aria-hidden="true">
                                    <path d="m18 6-12 12M6 6l12 12" />
                                </svg>
                            </button>
                            {productImages.length > 1 && (
                                <button
                                    type="button"
                                    className="product-image-arrow product-gallery-lightbox-arrow is-previous"
                                    aria-label="Show previous product image"
                                    onClick={() => changeImage(-1)}
                                >
                                    <svg viewBox="0 0 24 24" aria-hidden="true">
                                        <path d="m15 18-6-6 6-6" />
                                    </svg>
                                </button>
                            )}
                            <Image
                                src={productImages[selectedImageIndex]}
                                width={500}
                                height={500}
                                alt={product.title?.replace(/&amp;/g, "&")}
                                draggable={false}
                                onPointerDown={handleImagePointerDown}
                                onPointerUp={handleImagePointerUp}
                                onPointerCancel={() => {
                                    swipeStartX.current = null;
                                }}
                                onTouchStart={handleImageTouchStart}
                                onTouchEnd={handleImageTouchEnd}
                                onTouchCancel={() => {
                                    touchStartX.current = null;
                                }}
                                className="product-gallery-lightbox-image"
                            />
                            {productImages.length > 1 && (
                                <button
                                    type="button"
                                    className="product-image-arrow product-gallery-lightbox-arrow is-next"
                                    aria-label="Show next product image"
                                    onClick={() => changeImage(1)}
                                >
                                    <svg viewBox="0 0 24 24" aria-hidden="true">
                                        <path d="m9 18 6-6-6-6" />
                                    </svg>
                                </button>
                            )}
                            {productImages.length > 1 && (
                                <div className="product-gallery-lightbox-thumbnails">
                                    {productImages.map((image, index) => (
                                        <button
                                            key={`${image}-${index}`}
                                            type="button"
                                            className={`product-image-thumbnail ${
                                                selectedImageIndex === index ? "is-selected" : ""
                                            }`}
                                            aria-label={`View image ${index + 1}`}
                                            aria-pressed={selectedImageIndex === index}
                                            onClick={() => setSelectedImageIndex(index)}
                                        >
                                            <Image
                                                src={image}
                                                width={64}
                                                height={64}
                                                alt=""
                                                style={{ objectFit: "cover" }}
                                            />
                                        </button>
                                    ))}
                                </div>
                            )}
                        </div>
                    </div>
                )}
                <style jsx global>
                    {`
            .card-m-01 h6 {
              font-family: var(--font-sec) !important;
              font-size: 16px;
              font-weight: bold;
              text-transform: capitalize;
            }
            .card-m-01 {
              border-radius: 8px;
              background-color: #f7f6f3;
              padding: 15px 15px 30px 15px;
              width: 100%;
            }
            .mut {
              font-family: var(--font-sec) !important;
              font-size: 16px;
              font-weight: normal;
              line-height: 1.5;
              color: #4a4a4a !important;
            }
            .card-m-01 .card-pick {
              position: relative;
              text-align: center;
              margin-bottom: 30px;
              width: 100%;
              height: auto;
            }
            .card-pick img {
              width: 100%;
              height: 100%;
            }
            .product-image-open {
              display: block;
              width: 100%;
              padding: 0;
              border: 0;
              background: transparent;
              cursor: zoom-in;
            }
            .product-image-open:focus-visible {
              outline: 2px solid #ff8c3a;
              outline-offset: 3px;
            }
            .product-image-navigation {
              position: absolute;
              top: 50%;
              right: 0;
              left: 0;
              z-index: 1;
              display: flex;
              align-items: center;
              justify-content: space-between;
              padding: 0 10px;
              transform: translateY(-50%);
              pointer-events: none;
            }
            .product-image-arrow {
              display: grid;
              width: 40px;
              height: 40px;
              place-items: center;
              padding: 0;
              border: 1px solid rgba(0, 0, 0, 0.08);
              border-radius: 50%;
              background: rgba(255, 255, 255, 0.94);
              color: #292929;
              box-shadow: 0 2px 10px rgba(0, 0, 0, 0.16);
              cursor: pointer;
              pointer-events: auto;
              transition: background-color 0.2s ease, color 0.2s ease, transform 0.2s ease;
            }
            .product-image-arrow:hover {
              background: #ff8c3a;
              color: #fff;
              transform: scale(1.06);
            }
            .product-image-arrow:focus-visible {
              outline: 2px solid #ff8c3a;
              outline-offset: 3px;
            }
            .product-image-arrow svg {
              width: 20px;
              height: 20px;
              fill: none;
              stroke: currentColor;
              stroke-linecap: round;
              stroke-linejoin: round;
              stroke-width: 2;
            }
            .product-image-thumbnails {
              display: flex;
              gap: 8px;
              margin: -18px 0 18px;
              overflow-x: auto;
            }
            .product-image-thumbnail {
              flex: 0 0 56px;
              width: 56px;
              height: 56px;
              padding: 2px;
              overflow: hidden;
              border: 1px solid #d5d5d5;
              border-radius: 4px;
              background: #fff;
              cursor: pointer;
            }
            .product-image-thumbnail.is-selected {
              border-color: #ff8c3a;
            }
            .product-image-thumbnail img {
              width: 100%;
              height: 100%;
            }
            .product-gallery-lightbox {
              position: fixed;
              inset: 0;
              z-index: 2000;
              display: flex;
              align-items: center;
              justify-content: center;
              padding: 24px;
              background: rgba(0, 0, 0, 0.92);
            }
            .product-gallery-lightbox-content {
              position: relative;
              display: flex;
              width: 100%;
              height: 100%;
              align-items: center;
              justify-content: center;
            }
            .product-gallery-lightbox-image {
              display: block;
              width: 500px;
              height: 500px;
              max-width: 90vw;
              max-height: 80vh;
              margin-bottom: 24px;
              object-fit: contain;
              touch-action: pan-y;
            }
            .product-gallery-close {
              position: absolute;
              top: 8px;
              right: 8px;
              z-index: 2;
              display: grid;
              width: 44px;
              height: 44px;
              place-items: center;
              padding: 0;
              border: 1px solid rgba(255, 255, 255, 0.35);
              border-radius: 50%;
              background: rgba(255, 255, 255, 0.12);
              color: #fff;
              cursor: pointer;
            }
            .product-gallery-close svg {
              width: 22px;
              height: 22px;
              fill: none;
              stroke: currentColor;
              stroke-linecap: round;
              stroke-width: 2;
            }
            .product-gallery-lightbox-arrow {
              position: absolute;
              z-index: 1;
            }
            .product-gallery-lightbox-arrow.is-previous {
              left: 12px;
            }
            .product-gallery-lightbox-arrow.is-next {
              right: 12px;
            }
            .product-gallery-lightbox-thumbnails {
              position: absolute;
              right: 0;
              bottom: 8px;
              left: 0;
              display: flex;
              justify-content: center;
              gap: 8px;
              overflow-x: auto;
              padding: 8px;
            }
            .product-gallery-lightbox-thumbnails .product-image-thumbnail {
              flex-basis: 64px;
              width: 64px;
              height: 64px;
              border-color: rgba(255, 255, 255, 0.45);
            }
            .form-ff {
              display: grid;
              grid-template-columns: 4fr 2fr;
              gap: 0px;
            }
            .sold-out-box {
              border: 1px solid #b55f5f;
              border-radius: 4px;
              background: #b95757;
              color: #ffffff;
              font-size: 15px;
              font-weight: 600;
              padding: 10px 15px;
              text-align: center;
              text-transform: uppercase;
              width: 100%;
            }
            .fw-bold-bg {
              border-radius: 0px 4px 4px 0px;
              background-color: #ff8c3a;
              background-image: linear-gradient(to right, #f9d2ac, #ff8c3a);
              display: flex;
              align-items: center;
              justify-content: right;
              padding-right: 15px;
              font-weight: bold;
              color: #4a4a4a;
              padding: 10px 20px;
            }
            .form-select {
              border-color: #ff8c3a;
              font-size: 15px;
              border-right-color: transparent;
              border-radius: 4px 0px 0px 4px;
            }
            .di-sec {
              height: 20px;
              margin-top: 7px;
              text-align: right;
            }
            .small-p {
              color: #4a4a4a;
              font-weight: bold;
              font-size: 14px;
              margin-bottom: 0;
            }
            .small-c {
              font-size: 14px;
              color: #d95404;
              margin-top: -20px;
              font-weight: 600;
              margin-bottom: 30px;
            }
            @media (max-width: 767px) {
              .small-p {
                font-size: 13px !important;
              }
              .small-c {
                font-size: 15px !important;
                margin-top: -22px !important;
              }
              .form-select {
                border-right-color: #ff8c3a;
                border-radius: 4px;
                margin-bottom: 3px;
              }
              .fw-bold-bg {
                border-radius: 4px;
              }
            }
          `}
                </style>
            </div>
        </>
    );
}
