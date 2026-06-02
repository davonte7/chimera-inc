using UnityEngine;
using UnityEngine.SceneManagement;

namespace ChimeraInc.UI
{
    public class MainMenuController : MonoBehaviour
    {
        [SerializeField] private string playSceneName = "GameScene";

        public void PlayGame()
        {
            if (!string.IsNullOrWhiteSpace(playSceneName))
            {
                SceneManager.LoadScene(playSceneName);
            }
            else
            {
                Debug.LogWarning("Play scene name is empty.");
            }
        }

        public void OpenSettings()
        {
            Debug.Log("Settings button pressed. Settings menu not implemented yet.");
        }

        public void QuitGame()
        {
            Application.Quit();
        }
    }
}
