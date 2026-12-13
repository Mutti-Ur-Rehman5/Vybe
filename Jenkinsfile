pipeline {
    agent any

    options {
        timestamps()
    }

    environment {
        BACKEND_IMAGE = "vybe-backend:ci-${BUILD_NUMBER}"
        FRONTEND_IMAGE = "vybe-frontend:ci-${BUILD_NUMBER}"
    }

    stages {

        stage('Checkout') {
            steps {
                echo 'Source code checkout successful'
            }
        }

        stage('Backend Docker Build') {
            steps {
                sh '''
                    docker build \
                    -t "$BACKEND_IMAGE" \
                    ./backend
                '''
            }
        }

        stage('Frontend Docker Build') {
            steps {
                sh '''
                    docker build \
                    --build-arg VITE_SERVER_URL= \
                    -t "$FRONTEND_IMAGE" \
                    ./frontend
                '''
            }
        }

        stage('Build Verification') {
            steps {
                sh '''
                    docker image inspect "$BACKEND_IMAGE"
                    docker image inspect "$FRONTEND_IMAGE"
                '''
                echo 'Both Docker images built successfully'
            }
        }
    }

    post {
        success {
            echo 'VYBE CI PIPELINE SUCCESSFUL'
        }

        failure {
            echo 'VYBE CI PIPELINE FAILED'
        }
    }
}
