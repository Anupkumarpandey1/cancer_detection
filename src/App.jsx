import React, { useState, useEffect, useRef, useCallback } from 'react';
import './App.css';

const URL = "https://teachablemachine.withgoogle.com/models/7na39eFZO/";

function App() {
    const [modelLoaded, setModelLoaded] = useState(false);
    const [analysisVisible, setAnalysisVisible] = useState(false);
    const [isWebcamActive, setIsWebcamActive] = useState(false);
    const [previewImageSrc, setPreviewImageSrc] = useState(null);
    const [predictions, setPredictions] = useState([]);
    const [isAnalyzing, setIsAnalyzing] = useState(false);
    const [showLoadingModel, setShowLoadingModel] = useState(false);
    const [dragOver, setDragOver] = useState(false);

    const modelRef = useRef(null);
    const webcamRef = useRef(null);
    const requestRef = useRef(null);
    const webcamContainerRef = useRef(null);
    const fileInputRef = useRef(null);

    const initModel = useCallback(async () => {
        if (modelRef.current) return;
        try {
            const modelURL = URL + "model.json";
            const metadataURL = URL + "metadata.json";
            if (!window.tmImage) {
                console.error("tmImage library not loaded");
                return;
            }
            const model = await window.tmImage.load(modelURL, metadataURL);
            modelRef.current = model;
            setModelLoaded(true);
            console.log("Model loaded successfully");
        } catch (error) {
            console.error("Error loading model:", error);
            alert("Error loading the analysis model. Please try again later.");
        }
    }, []);

    useEffect(() => {
        initModel();
    }, [initModel]);

    const loop = async () => {
        if (webcamRef.current && webcamRef.current.canvas && webcamRef.current.canvas.parentElement) {
            webcamRef.current.update();
            await predict(webcamRef.current.canvas);
            requestRef.current = window.requestAnimationFrame(loop);
        }
    };

    const initWebcam = async () => {
        if (!modelRef.current) await initModel();

        try {
            if (webcamRef.current) webcamRef.current.stop();

            if (webcamContainerRef.current) {
                webcamContainerRef.current.innerHTML = '';
            }

            setIsWebcamActive(true);
            setPreviewImageSrc(null);

            const flip = true;
            const webcam = new window.tmImage.Webcam(400, 400, flip);
            webcamRef.current = webcam;
            await webcam.setup();
            await webcam.play();

            if (webcamContainerRef.current) {
                webcamContainerRef.current.appendChild(webcam.canvas);
            }

            requestRef.current = window.requestAnimationFrame(loop);
        } catch (error) {
            console.error("Error starting webcam:", error);
            alert("Error accessing webcam. Please ensure you have granted camera permissions.");
            setIsWebcamActive(false);
        }
    };

    const stopWebcam = () => {
        if (webcamRef.current) {
            webcamRef.current.stop();
            if (requestRef.current) {
                window.cancelAnimationFrame(requestRef.current);
            }
            if (webcamContainerRef.current) {
                webcamContainerRef.current.innerHTML = '';
            }
            webcamRef.current = null;
        }
        setIsWebcamActive(false);
    };

    const predict = async (imageElement) => {
        try {
            if (!modelRef.current) throw new Error('Model not loaded');

            const preds = await modelRef.current.predict(imageElement);
            const sortedPreds = [...preds].sort((a, b) => b.probability - a.probability);
            setPredictions(sortedPreds);
            return sortedPreds;
        } catch (error) {
            console.error('Prediction error:', error);
        }
    };

    const handleShowAnalysis = async () => {
        setAnalysisVisible(true);
        if (!modelRef.current) {
            setShowLoadingModel(true);
            await initModel();
            setShowLoadingModel(false);
        }
        setTimeout(() => {
            document.getElementById('analysisTools')?.scrollIntoView({ behavior: 'smooth' });
        }, 100);
    };

    const handleFileChange = async (e) => {
        const file = e.target.files[0];
        if (file) {
            stopWebcam();
            if (!modelRef.current) await initModel();

            const reader = new FileReader();
            reader.onload = (event) => {
                setPreviewImageSrc(event.target.result);
                setPredictions([]);
            };
            reader.readAsDataURL(file);
        }
    };

    const handleDragOver = (e) => {
        e.preventDefault();
        setDragOver(true);
    };

    const handleDragLeave = (e) => {
        e.preventDefault();
        setDragOver(false);
    };

    const handleDrop = async (e) => {
        e.preventDefault();
        setDragOver(false);

        if (!modelRef.current) await initModel();

        const file = e.dataTransfer.files[0];
        if (file && file.type.startsWith('image/')) {
            stopWebcam();
            if (fileInputRef.current) fileInputRef.current.files = e.dataTransfer.files;
            const reader = new FileReader();
            reader.onload = (event) => {
                setPreviewImageSrc(event.target.result);
                setPredictions([]);
            };
            reader.readAsDataURL(file);
        }
    };

    const triggerFileInput = () => {
        if (fileInputRef.current) fileInputRef.current.click();
    };

    const analyzeUpload = async () => {
        if (!previewImageSrc) {
            alert('Please select an image first!');
            return;
        }

        if (!modelRef.current) await initModel();

        try {
            setIsAnalyzing(true);
            const tempImage = new Image();
            tempImage.src = previewImageSrc;
            await tempImage.decode();

            await predict(tempImage);
        } catch (error) {
            console.error('Analysis error:', error);
            alert('Error analyzing the image. Please try again.');
        } finally {
            setIsAnalyzing(false);
        }
    };

    const topPrediction = predictions.length > 0 ? predictions[0] : null;

    return (
        <>
            <nav className="navbar">
                <div className="nav-content">
                    <div className="logo"> 🫁 Lung<b style={{ color: 'pink' }}>Care</b></div>
                    <ul className="nav-links">
                        <li><a href="#about">About</a></li>
                        <li><a href="#about">Prevention</a></li>
                        <li><a href="#analysis">Analysis</a></li>
                    </ul>
                </div>
            </nav>

            <header className="hero">
                <div className="hero-content">
                    <h1>Understanding Lung Cancer</h1>
                    <p className="hero-subtitle">Early detection saves lives. Learn about prevention and get your CT scan analyzed.</p>
                    <a href="#analysis" className="cta-button">Get Started</a>
                </div>
                <div className="hero-overlay"></div>
            </header>

            <main className="content">
                <section id="about" className="info-section">
                    <h2>What is Lung Cancer?</h2>
                    <p className="section-intro">Lung cancer begins in the lungs and occurs when cells in the lung grow out of control. These abnormal cells can form tumors and spread to other parts of the body.</p>

                    <div className="info-grid">
                        <div className="info-card">
                            <div className="card-icon">⚠️</div>
                            <h3>Risk Factors</h3>
                            <ul>
                                <li>Smoking</li>
                                <li>Exposure to secondhand smoke</li>
                                <li>Exposure to radon gas</li>
                                <li>Family history</li>
                                <li>Environmental factors</li>
                            </ul>
                        </div>

                        <div className="info-card">
                            <div className="card-icon">🛡️</div>
                            <h3>Prevention</h3>
                            <ul>
                                <li>Don't smoke or quit smoking</li>
                                <li>Avoid secondhand smoke</li>
                                <li>Test your home for radon</li>
                                <li>Exercise regularly</li>
                                <li>Maintain a healthy diet</li>
                            </ul>
                        </div>

                        <div className="info-card">
                            <div className="card-icon">🔔</div>
                            <h3>Warning Signs</h3>
                            <ul>
                                <li>Persistent cough</li>
                                <li>Chest pain</li>
                                <li>Shortness of breath</li>
                                <li>Unexplained weight loss</li>
                                <li>Coughing up blood</li>
                            </ul>
                        </div>
                    </div>
                </section>

                <section id="analysis" className="analysis-section">
                    <h2>CT Scan Analysis</h2>
                    <h1 className="section-intro">
                        Early detection is crucial for successful treatment. Our AI-powered tool can help analyze your CT scan images.
                    </h1>
                    <h3 style={{ paddingBottom: '20px', fontSize: '25px', paddingLeft: '20px' }}>Instructions :- </h3>
                    <ol className="instructions-list" >
                        <li> 💥Point the camera only at the CT scan.</li>
                        <li> 💥Complete CT scan image should be captured.</li>
                        <li> 💥Ensure that the CT scan is in focus.</li>
                        <li> 💥No zoom should be applied that crops out the CT scan.</li>
                    </ol>

                    <button
                        id="showAnalysisBtn"
                        className="analyze-btn"
                        style={{ marginBottom: '80px', marginTop: '50px' }}
                        onClick={handleShowAnalysis}
                        disabled={showLoadingModel || (!modelLoaded && analysisVisible)}
                    >
                        {showLoadingModel ? "Loading..." : "Start Analysis"}
                    </button>

                    {analysisVisible && (
                        <div id="analysisTools">
                            <div className="analysis-options">
                                <button onClick={initWebcam} className="option-btn">Use Webcam</button>
                                <button onClick={stopWebcam} className="option-btn">Stop Webcam</button>
                            </div>
                            <div className="analysis-options">
                                <button className="option-btn" style={{ position: 'relative' }}>
                                    Import file
                                    <input
                                        type="file"
                                        id="fileInputSelect"
                                        accept="image/*"
                                        onChange={handleFileChange}
                                        style={{ position: 'absolute', top: 0, left: 0, opacity: 0, width: '100%', height: '100%', cursor: 'pointer' }}
                                    />
                                </button>
                            </div>

                            <div className="tool-container">
                                {isWebcamActive && (
                                    <div id="webcam-section">
                                        <h3>Webcam Analysis</h3>
                                        <div id="webcam-container" className="webcam-container" ref={webcamContainerRef}></div>
                                    </div>
                                )}

                                <div className="upload-section">
                                    <div
                                        className="upload-area"
                                        style={{
                                            borderColor: dragOver ? '#3498DB' : '#ccc',
                                            backgroundColor: dragOver ? '#f8f9fa' : 'transparent',
                                            cursor: 'pointer'
                                        }}
                                        onClick={triggerFileInput}
                                        onDragOver={handleDragOver}
                                        onDragLeave={handleDragLeave}
                                        onDrop={handleDrop}
                                    >
                                        <input
                                            type="file"
                                            id="fileInput"
                                            accept="image/*"
                                            className="file-input"
                                            style={{ display: 'none' }}
                                            ref={fileInputRef}
                                            onChange={handleFileChange}
                                        />
                                        <div className="upload-content">
                                            <div className="upload-icon">📁</div>
                                            <p>Drag & drop your CT scan or click to browse</p>
                                        </div>
                                    </div>
                                    {previewImageSrc && (
                                        <div className="preview-container">
                                            <img id="previewImage" src={previewImageSrc} alt="Preview" />
                                        </div>
                                    )}
                                    <button
                                        onClick={analyzeUpload}
                                        className="analyze-btn"
                                        disabled={isAnalyzing || !modelLoaded}
                                    >
                                        {isAnalyzing ? 'Analyzing...' : 'Analyze Image'}
                                    </button>
                                </div>

                                {predictions.length > 0 && (
                                    <div id="results-section">
                                        <h3>Analysis Results</h3>
                                        <div id="label-container" className="results-grid">
                                            {predictions.map((p, idx) => {
                                                const percentage = (p.probability * 100).toFixed(2);
                                                return (
                                                    <div className="result-card" key={idx}>
                                                        <h3>{p.className}</h3>
                                                        <div className="probability-bar">
                                                            <div className="probability-fill" style={{ width: `${percentage}%` }}></div>
                                                        </div>
                                                        <p>Matching Percentage: {percentage}%</p>
                                                    </div>
                                                );
                                            })}
                                        </div>

                                        {topPrediction && topPrediction.probability > 0.5 && (
                                            <div id="recommendations" className="recommendations-container">
                                                <div className="recommendation">
                                                    <h3 style={{ paddingBottom: '30px', fontSize: '40px' }} >Personalized Recommendations</h3>
                                                    <div className="recommendation-grid">
                                                        <div className="recommendation-card">
                                                            <h4 style={{ paddingTop: '25px', paddingBottom: '21px' }}>🏥 Medical Consultation</h4>
                                                            <ul>
                                                                <li>Schedule an appointment with a pulmonologist</li>
                                                                <li>Bring your CT scan results and analysis</li>
                                                                <li>Prepare a list of symptoms and concerns</li>
                                                            </ul>
                                                        </div>
                                                        <div className="recommendation-card">
                                                            <h4 style={{ paddingTop: '25px', paddingBottom: '21px' }}>📋 Next Steps</h4>
                                                            <ul>
                                                                <li>Regular follow-up appointments</li>
                                                                <li>Additional screening tests if recommended</li>
                                                                <li>Join a support group</li>
                                                            </ul>
                                                        </div>
                                                        <div className="recommendation-card">
                                                            <h4 style={{ paddingTop: '25px', paddingBottom: '21px' }}>💪 Lifestyle Changes</h4>
                                                            <ul>
                                                                <li>Maintain a healthy diet rich in antioxidants</li>
                                                                <li>Regular moderate exercise</li>
                                                                <li>Stress management techniques</li>
                                                            </ul>
                                                        </div>
                                                    </div>
                                                </div>
                                            </div>
                                        )}
                                    </div>
                                )}
                            </div>
                        </div>
                    )}
                </section>
            </main>

            <footer className="footer">
                <div className="footer-content">
                    <div className="footer-section">
                        <h4>Important Notice</h4>
                        <p>This tool is for educational purposes only and should not replace professional medical advice.</p>
                    </div>
                    <div className="footer-section">
                        <h4>Emergency</h4>
                        <p>If you're experiencing severe symptoms, please contact emergency services immediately.</p>
                    </div>
                </div>
            </footer>
        </>
    );
}

export default App;
