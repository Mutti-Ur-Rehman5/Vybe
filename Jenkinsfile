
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
                    --build-arg VITE_SERVER_URL=http://13.236.160.253 \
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

        stage('Deployment Access Check') {
            steps {
                sh '''
                    echo "========== JENKINS USER =========="
                    whoami

                    echo "========== APPLICATION DIRECTORY =========="
                    if [ -d /var/www/Vybe/backend ]; then
                        echo "Backend directory exists"
                    else
                        echo "Backend directory not found"
                    fi

                    echo "========== PM2 ACCESS =========="
                    if sudo -n -u ubuntu bash -lc 'pm2 list'; then
                        echo "PM2 access available"
                    else
                        echo "PM2 access not configured"
                    fi
                '''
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
