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
    const rawZoomImages = Array.isArray(product.zoomImages)
        ? product.zoomImages.filter((image) => typeof image === "string" && image.trim())
        : [];
    const galleryImages = rawZoomImages.length > 0
        ? rawZoomImages
        : typeof product.zoomImage === "string" && product.zoomImage.trim()
            ? [product.zoomImage.trim()]
            : productImages;
    const pricedOptions = options.filter((opt) => {
        const price = Number(opt.price || opt.pricePerSet);

        return Number.isFinite(price) && price > 0;
    });
    
    const isSoldOut =
        product?.soldOut ||
        product?.status?.toLowerCase() === "sold-out" ||
        pricedOptions.length === 0;
    const MIN_ZOOM = 1;
    const MAX_ZOOM = 4;
    const [selected, setSelected] = useState(pricedOptions[0] || null);
    const [selectedImageIndex, setSelectedImageIndex] = useState(0);
    const [isGalleryOpen, setIsGalleryOpen] = useState(false);
    const [zoomScale, setZoomScale] = useState(MIN_ZOOM);
    const [panOffset, setPanOffset] = useState({ x: 0, y: 0 });
    const [isDraggingPan, setIsDraggingPan] = useState(false);
    const lightboxContentRef = useRef(null);
    const dragStartRef = useRef(null);
    const didDragRef = useRef(false);
    const zoomScaleRef = useRef(MIN_ZOOM);

    const clampPan = (x, y, scale) => {
        if (scale <= MIN_ZOOM) return { x: 0, y: 0 };
        const container = lightboxContentRef.current;
        const maxX = container ? (container.clientWidth * (scale - 1)) / 2 : 350 * (scale - 1);
        const maxY = container ? (container.clientHeight * (scale - 1)) / 2 : 350 * (scale - 1);
        return {
            x: Math.min(maxX, Math.max(-maxX, x)),
            y: Math.min(maxY, Math.max(-maxY, y)),
        };
    };

    const resetZoom = () => {
        zoomScaleRef.current = MIN_ZOOM;
        setZoomScale(MIN_ZOOM);
        setPanOffset({ x: 0, y: 0 });
        setIsDraggingPan(false);
        dragStartRef.current = null;
    };

    const setZoom = (nextValue) => {
        const clamped = Math.min(
            MAX_ZOOM,
            Math.max(MIN_ZOOM, Number(nextValue.toFixed(2))),
        );
        zoomScaleRef.current = clamped;
        setZoomScale(clamped);
        if (clamped <= MIN_ZOOM) {
            setPanOffset({ x: 0, y: 0 });
        } else {
            setPanOffset((prev) => clampPan(prev.x, prev.y, clamped));
        }
    };

    const applyZoomDelta = (delta) => {
        setZoom(zoomScaleRef.current + delta);
    };

    const changeImage = (direction) => {
        if (galleryImages.length <= 1) return;
        resetZoom();
        setSelectedImageIndex((currentIndex) =>
            (currentIndex + direction + galleryImages.length) % galleryImages.length,
        );
    };

    const selectGalleryImage = (index) => {
        resetZoom();
        setSelectedImageIndex(index);
    };

    const handleLightboxPointerDown = (event) => {
        if (event.pointerType === "mouse" && event.button !== 0) return;
        didDragRef.current = false;
        dragStartRef.current = {
            x: event.clientX,
            y: event.clientY,
            panX: panOffset.x,
            panY: panOffset.y,
        };
        if (zoomScale > MIN_ZOOM) {
            setIsDraggingPan(true);
            event.currentTarget.setPointerCapture?.(event.pointerId);
        }
    };

    const handleLightboxPointerMove = (event) => {
        if (!dragStartRef.current) return;
        const dx = event.clientX - dragStartRef.current.x;
        const dy = event.clientY - dragStartRef.current.y;

        if (Math.abs(dx) > 5 || Math.abs(dy) > 5) {
            didDragRef.current = true;
        }

        if (zoomScale > MIN_ZOOM) {
            setPanOffset(
                clampPan(
                    dragStartRef.current.panX + dx,
                    dragStartRef.current.panY + dy,
                    zoomScale,
                ),
            );
        }
    };

    const handleLightboxPointerUp = (event) => {
        if (!dragStartRef.current) return;
        const dx = event.clientX - dragStartRef.current.x;
        dragStartRef.current = null;
        setIsDraggingPan(false);

        if (event.currentTarget.hasPointerCapture?.(event.pointerId)) {
            event.currentTarget.releasePointerCapture(event.pointerId);
        }

        if (zoomScale === MIN_ZOOM && Math.abs(dx) >= 40 && galleryImages.length > 1) {
            didDragRef.current = true;
            changeImage(dx < 0 ? 1 : -1);
        }
    };

    const handleLightboxPointerCancel = () => {
        dragStartRef.current = null;
        setIsDraggingPan(false);
    };

    const handleLightboxImageClick = () => {
        if (didDragRef.current) {
            didDragRef.current = false;
            return;
        }
        if (zoomScale > MIN_ZOOM) {
            resetZoom();
        } else {
            setZoom(2);
        }
    };

    const closeGallery = () => {
        setIsGalleryOpen(false);
        setSelectedImageIndex(0);
        resetZoom();
    };

    const openGallery = () => {
        if (galleryImages.length === 0) return;
        setSelectedImageIndex(0);
        resetZoom();
        setIsGalleryOpen(true);
    };

    useEffect(() => {
        if (!isGalleryOpen) return;

        const previousOverflow = document.body.style.overflow;
        document.body.style.overflow = "hidden";

        const handleKeyDown = (event) => {
            if (event.key === "Escape") {
                closeGallery();
            } else if (event.key === "ArrowLeft" && galleryImages.length > 1) {
                event.preventDefault();
                resetZoom();
                setSelectedImageIndex(
                    (currentIndex) =>
                        (currentIndex - 1 + galleryImages.length) % galleryImages.length,
                );
            } else if (event.key === "ArrowRight" && galleryImages.length > 1) {
                event.preventDefault();
                resetZoom();
                setSelectedImageIndex(
                    (currentIndex) => (currentIndex + 1) % galleryImages.length,
                );
            } else if (event.key === "+" || event.key === "=") {
                event.preventDefault();
                applyZoomDelta(0.5);
            } else if (event.key === "-") {
                event.preventDefault();
                applyZoomDelta(-0.5);
            } else if (event.key === "0") {
                event.preventDefault();
                resetZoom();
            }
        };

        const contentElement = lightboxContentRef.current;
        const handleWheel = (event) => {
            event.preventDefault();
            const delta = event.deltaY < 0 ? 0.25 : -0.25;
            applyZoomDelta(delta);
        };

        window.addEventListener("keydown", handleKeyDown);
        contentElement?.addEventListener("wheel", handleWheel, { passive: false });

        return () => {
            document.body.style.overflow = previousOverflow;
            window.removeEventListener("keydown", handleKeyDown);
            contentElement?.removeEventListener("wheel", handleWheel);
        };
    }, [isGalleryOpen, galleryImages.length]);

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
                            onClick={openGallery}
                        >
                            {productImages.length > 0 && (
                                <>
                                    <Image
                                        src={productImages[0]}
                                        width={400}
                                        height={400}
                                        alt={product.title?.replace(/&amp;/g, "&")}
                                        draggable={false}
                                        className={`product-image-primary ${
                                            productImages.length > 1 ? "has-hover-image" : ""
                                        }`}
                                        style={{ objectFit: "contain" }}
                                    />
                                    {productImages.length > 1 && (
                                        <Image
                                            src={productImages[1]}
                                            width={400}
                                            height={400}
                                            alt={`${product.title?.replace(/&amp;/g, "&") || "Product"} alternate view`}
                                            draggable={false}
                                            className="product-image-secondary"
                                            style={{ objectFit: "contain" }}
                                        />
                                    )}
                                </>
                            )}
                        </button>
                        {/* Slider functionality commented out - images show on zoom and second image on hover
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
                        */}
                    </div>
                    {/* Slider thumbnails commented out - images show in zoom gallery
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
                    */}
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
                        onClick={closeGallery}
                    >
                        <div
                            ref={lightboxContentRef}
                            className="product-gallery-lightbox-content"
                            onClick={(event) => event.stopPropagation()}
                        >
                            <div className="product-gallery-toolbar">
                                {galleryImages.length > 1 && (
                                    <span className="product-gallery-counter">
                                        {selectedImageIndex + 1} / {galleryImages.length}
                                    </span>
                                )}
                                <button
                                    type="button"
                                    className="product-gallery-zoom-btn"
                                    aria-label="Zoom out"
                                    disabled={zoomScale <= MIN_ZOOM}
                                    onClick={() => applyZoomDelta(-0.5)}
                                >
                                    -
                                </button>
                                <button
                                    type="button"
                                    className="product-gallery-zoom-level"
                                    aria-label="Reset zoom"
                                    disabled={zoomScale <= MIN_ZOOM}
                                    onClick={resetZoom}
                                >
                                    {Math.round(zoomScale * 100)}%
                                </button>
                                <button
                                    type="button"
                                    className="product-gallery-zoom-btn"
                                    aria-label="Zoom in"
                                    disabled={zoomScale >= MAX_ZOOM}
                                    onClick={() => applyZoomDelta(0.5)}
                                >
                                    +
                                </button>
                            </div>
                            <button
                                type="button"
                                className="product-gallery-close"
                                aria-label="Close image gallery"
                                onClick={closeGallery}
                            >
                                <svg viewBox="0 0 24 24" aria-hidden="true">
                                    <path d="m18 6-12 12M6 6l12 12" />
                                </svg>
                            </button>
                            {galleryImages.length > 1 && (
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
                            <div
                                className="product-gallery-lightbox-stage"
                                onPointerDown={handleLightboxPointerDown}
                                onPointerMove={handleLightboxPointerMove}
                                onPointerUp={handleLightboxPointerUp}
                                onPointerCancel={handleLightboxPointerCancel}
                                onClick={handleLightboxImageClick}
                                style={{
                                    touchAction: zoomScale > MIN_ZOOM ? "none" : "pan-y",
                                    cursor:
                                        zoomScale > MIN_ZOOM
                                            ? isDraggingPan
                                                ? "grabbing"
                                                : "grab"
                                            : "zoom-in",
                                }}
                            >
                                <Image
                                    src={galleryImages[selectedImageIndex]}
                                    width={1600}
                                    height={1600}
                                    unoptimized
                                    alt={product.title?.replace(/&amp;/g, "&")}
                                    draggable={false}
                                    className="product-gallery-lightbox-image"
                                    style={{
                                        transform: `translate3d(${panOffset.x}px, ${panOffset.y}px, 0) scale(${zoomScale})`,
                                        transition: isDraggingPan ? "none" : "transform 0.18s ease-out",
                                    }}
                                />
                            </div>
                            {galleryImages.length > 1 && (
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
                            {galleryImages.length > 1 && (
                                <div className="product-gallery-lightbox-thumbnails">
                                    {galleryImages.map((image, index) => (
                                        <button
                                            key={`${image}-${index}`}
                                            type="button"
                                            className={`product-image-thumbnail ${
                                                selectedImageIndex === index ? "is-selected" : ""
                                            }`}
                                            aria-label={`View image ${index + 1}`}
                                            aria-pressed={selectedImageIndex === index}
                                            onClick={() => selectGalleryImage(index)}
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
              position: relative;
              display: block;
              width: 100%;
              padding: 0;
              border: 0;
              overflow: hidden;
              background: transparent;
              cursor: zoom-in;
            }
            .card-pick .product-image-primary {
              display: block;
              width: 100%;
              height: auto;
              transition: opacity 0.3s ease;
            }
            .card-pick .product-image-secondary {
              position: absolute;
              inset: 0;
              width: 100%;
              height: 100%;
              opacity: 0;
              pointer-events: none;
              transition: opacity 0.3s ease;
            }
            .product-image-open:hover .product-image-primary.has-hover-image,
            .product-image-open:focus-visible .product-image-primary.has-hover-image {
              opacity: 0;
            }
            .product-image-open:hover .product-image-secondary,
            .product-image-open:focus-visible .product-image-secondary {
              opacity: 1;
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
              padding-top: 56px;
              padding-bottom: 84px;
              align-items: center;
              justify-content: center;
            }
            .product-gallery-toolbar {
              position: absolute;
              top: 8px;
              left: 8px;
              z-index: 3;
              display: flex;
              align-items: center;
              gap: 6px;
              padding: 4px 8px;
              border: 1px solid rgba(255, 255, 255, 0.28);
              border-radius: 999px;
              background: rgba(0, 0, 0, 0.55);
              color: #fff;
              backdrop-filter: blur(6px);
            }
            .product-gallery-counter {
              padding: 0 6px;
              font-size: 13px;
              font-weight: 600;
              color: rgba(255, 255, 255, 0.9);
            }
            .product-gallery-zoom-btn,
            .product-gallery-zoom-level {
              display: grid;
              min-width: 32px;
              height: 32px;
              place-items: center;
              padding: 0 8px;
              border: 0;
              border-radius: 999px;
              background: rgba(255, 255, 255, 0.14);
              color: #fff;
              font-size: 14px;
              font-weight: 600;
              cursor: pointer;
              transition: background-color 0.2s ease, opacity 0.2s ease;
            }
            .product-gallery-zoom-btn:hover:not(:disabled),
            .product-gallery-zoom-level:hover:not(:disabled) {
              background: #ff8c3a;
            }
            .product-gallery-zoom-btn:disabled,
            .product-gallery-zoom-level:disabled {
              opacity: 0.45;
              cursor: default;
            }
            .product-gallery-lightbox-stage {
              display: flex;
              width: 100%;
              height: 100%;
              align-items: center;
              justify-content: center;
              overflow: hidden;
              user-select: none;
            }
            .product-gallery-lightbox-image {
              display: block;
              width: auto;
              height: auto;
              max-width: min(85vw, 900px);
              max-height: calc(100vh - 180px);
              object-fit: contain;
              transform-origin: center center;
              will-change: transform;
              pointer-events: none;
            }
            .product-gallery-close {
              position: absolute;
              top: 8px;
              right: 8px;
              z-index: 3;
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
              z-index: 3;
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
              z-index: 3;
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
