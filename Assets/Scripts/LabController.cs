using UnityEngine;
using UnityEngine.SceneManagement;

public class LabController : MonoBehaviour
{
    public void OnMenuClick()
    {
        SceneManager.LoadScene("MainMenu");
    }

    public void OnMapClick()
    {
        SceneManager.LoadScene("Map");
    }

}
