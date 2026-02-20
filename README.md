<h1 align="center">🧠 Cognitive Load Detection using Keystroke Dynamics</h1>

<p align="center">
A Research-Level Machine Learning System to Detect Cognitive Load 
Using Real-Time Keystroke Behavioral Analysis.
</p>

<hr>

<h2>📌 Project Overview</h2>

<p>
This project implements a cognitive load detection system based on 
keystroke dynamics. It analyzes user typing behavior such as hold time, 
flight time, typing variability, and error rate to predict whether 
a user is in a <b>Focused</b> or <b>Distracted</b> cognitive state.
</p>

<p>
The system is designed as a research prototype suitable for 
academic internships and behavioral AI experimentation.
</p>

<hr>

<h2>🚀 Key Features</h2>

<ul>
  <li>Real-time keystroke behavioral feature extraction</li>
  <li>Balanced dataset training to prevent prediction bias</li>
  <li>Random Forest classifier with robust generalization</li>
  <li>Stratified train-test split</li>
  <li>Confusion matrix & classification report evaluation</li>
  <li>Streamlit-based interactive research dashboard</li>
  <li>Probability-based prediction output</li>
</ul>

<hr>

<h2>🧠 Behavioral Features Used</h2>

<ul>
  <li>Average Hold Time</li>
  <li>Average Flight Time</li>
  <li>Standard Deviation of Hold Time</li>
  <li>Standard Deviation of Flight Time</li>
  <li>Backspace Count (Error Rate)</li>
  <li>Typing Speed</li>
  <li>Age (Demographic Control Feature)</li>
</ul>

<hr>

<h2>📊 Model Architecture</h2>

<ul>
  <li>Preprocessing: SimpleImputer (Mean Strategy)</li>
  <li>Feature Scaling: StandardScaler</li>
  <li>Classifier: RandomForestClassifier</li>
  <li>Imbalance Handling: Dataset Downsampling</li>
  <li>Evaluation Metrics: Precision, Recall, F1-Score</li>
</ul>

<hr>

<h2>📁 Project Structure</h2>

<pre>
cognitive-load-detection/
│
├── train.py
├── app.py
├── app_streamlit.py
├── model.pkl
├── scaler.pkl
├── imputer.pkl
├── ultimate_cognitive_dataset.xlsx
└── templates/
      └── index.html
</pre>

<hr>

<h2>⚙️ Installation</h2>

<pre>
pip install pandas numpy scikit-learn streamlit flask openpyxl
</pre>

<hr>

<h2>▶️ How to Run</h2>

<h3>Train the Model</h3>

<pre>
python train.py
</pre>

<h3>Run Flask App</h3>

<pre>
python app.py
</pre>

Open in browser:
<pre>
http://127.0.0.1:5000
</pre>

<h3>Run Streamlit Research App</h3>

<pre>
streamlit run app_streamlit.py
</pre>

<hr>

<h2>📈 Research Significance</h2>

<p>
Cognitive load detection has applications in:
</p>

<ul>
  <li>Human-Computer Interaction (HCI)</li>
  <li>Adaptive Learning Systems</li>
  <li>Behavioral Biometrics</li>
  <li>Productivity Monitoring</li>
  <li>Assistive Technologies</li>
</ul>

<hr>

<h2>🔬 Future Improvements</h2>

<ul>
  <li>SHAP-based model explainability</li>
  <li>SMOTE-based synthetic balancing</li>
  <li>Deep Learning models (LSTM for sequence modeling)</li>
  <li>Real-time visualization dashboard</li>
  <li>Cloud deployment</li>
</ul>

<hr>

<h2>👨‍💻 Author</h2>

<p>
Developed by <b>Amlan Satapathy</b> <br>
AI & Machine Learning Enthusiast <br>
Research-focused Behavioral AI Project
</p>

<hr>

<h2>⭐ If You Found This Interesting</h2>

<p>
Give this repository a star and feel free to contribute!
</p>
