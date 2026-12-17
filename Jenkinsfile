
pipeline {
    agent any

    options {
        timestamps()
        disableConcurrentBuilds()
    }

    environment {
        IMAGE_TAG = "ci-${BUILD_NUMBER}"
        BACKEND_IMAGE = "vybe-backend:ci-${BUILD_NUMBER}"
        FRONTEND_IMAGE = "vybe-frontend:ci-${BUILD_NUMBER}"
        APP_DIR = "/var/www/Vybe"
    }

    stages {

        stage('Checkout') {
            steps {
                checkout scm
                echo 'Source checkout successful'
            }
        }

        stage('Backend Docker Build') {
            steps {
                sh '''
                    set -e
                    docker build -t "$BACKEND_IMAGE" ./backend
                '''
            }
        }

        stage('Frontend Docker Build') {
            steps {
                sh '''
                    set -e
                    docker build \
                        --build-arg VITE_SERVER_URL=http://13.236.160.253 \
                        -t "$FRONTEND_IMAGE" ./frontend
                '''
            }
        }

        stage('Build Verification') {
            steps {
                sh '''
                    docker image inspect "$BACKEND_IMAGE" >/dev/null
                    docker image inspect "$FRONTEND_IMAGE" >/dev/null
                    echo "Both Docker images verified successfully"
                '''
            }
        }

        stage('Production Deployment') {
            steps {
                sh '''
                    set -eu

                    cd "$APP_DIR"

                    echo "Checking previous production images..."

                    OLD_BACKEND=$(docker inspect -f '{{.Config.Image}}' vybe-docker-backend)
                    OLD_FRONTEND=$(docker inspect -f '{{.Config.Image}}' vybe-docker-frontend)

                    echo "Previous backend: $OLD_BACKEND"
                    echo "Previous frontend: $OLD_FRONTEND"

                    export BACKEND_TAG="$IMAGE_TAG"
                    export FRONTEND_TAG="$IMAGE_TAG"

                    rollback() {
                        echo "Deployment failed. Rolling back..."

                        export BACKEND_TAG="${OLD_BACKEND##*:}"
                        export FRONTEND_TAG="${OLD_FRONTEND##*:}"

                        docker compose -p vybe -f "$APP_DIR/docker-compose.yml" up -d --no-build

                        echo "Rollback command completed"
                    }

                    echo "Deploying new Docker images..."

                    if ! docker compose -p vybe -f "$APP_DIR/docker-compose.yml" up -d --no-build; then
                        rollback
                        exit 1
                    fi

                    echo "Checking application health..."

                    HEALTH_OK=0

                    for attempt in $(seq 1 60); do
                        if curl -fsS http://127.0.0.1:18080/ >/dev/null &&
                           curl -fsS http://127.0.0.1:18000/api/health >/dev/null; then

                            HEALTH_OK=1
                            break
                        fi

                        sleep 2
                    done

                    if [ "$HEALTH_OK" -ne 1 ]; then
                        echo "Health check failed"
                        rollback
                        exit 1
                    fi

                    echo "New production images:"
                    docker inspect -f '{{.Config.Image}}' vybe-docker-backend
                    docker inspect -f '{{.Config.Image}}' vybe-docker-frontend

                    echo "VYBE PRODUCTION DEPLOYMENT SUCCESSFUL"
                '''
            }
        }
    }

    post {
        success {
            echo 'VYBE CI/CD PIPELINE SUCCESSFUL'
        }

        failure {
            echo 'VYBE CI/CD PIPELINE FAILED'
        }
    }
}
